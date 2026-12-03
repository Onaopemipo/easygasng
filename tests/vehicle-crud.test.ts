import test from "node:test";
import assert from "node:assert/strict";
import { fixture } from "./helpers/order-tracking-fixture";
import { setup } from "./helpers/daily-delivery-fixture";
import { id } from "../apps/web/lib/auth";
import { one } from "../apps/web/lib/db";
const password = "Tracking-fixture-only-123!";
const body = {
  branchId: "lagos",
  label: "SANDBOX vehicle CRUD",
  capacityGrams: 30000,
  lpgSuitable: false,
};
const fields = (v: any) => ({
  vehicleId: v.id,
  editToken: v.editToken,
  label: v.label,
  capacityGrams: Number(v.capacity_grams),
  lpgSuitable: v.lpg_suitable,
  physicalCapacityGrams:
    v.physical_capacity_grams == null
      ? null
      : Number(v.physical_capacity_grams),
  estimatedLitresPer100km:
    v.estimated_litres_per_100km == null
      ? null
      : Number(v.estimated_litres_per_100km),
  active: v.active,
});
async function ready() {
  const f = await fixture();
  await f.call("owner", "reauth", { password });
  const run = (who: string, action: string, input: any) =>
    f.call(who, action, { ...input, operationKey: id() });
  const get = async (vid: string, who = "owner") =>
    (await f.call(who, "fleet.summary")).vehicles.find(
      (v: any) => v.id === vid,
    );
  return { ...f, run, get };
}
test("VEH30-CRUD: create, details, edit, soft delete, restore and idempotent replay retain canonical record and audit", async () => {
  const f = await ready();
  try {
    const req = { ...body, operationKey: id() };
    const made = await f.call("owner", "fleet.vehicle.create", req);
    assert.equal(
      (await f.call("owner", "fleet.vehicle.create", req)).id,
      made.id,
    );
    let v = await f.get(made.id);
    assert.equal(v.label, body.label);
    assert.equal(v.lpg_suitable, false);
    const edit = {
      ...fields(v),
      label: "SANDBOX edited vehicle",
      capacityGrams: 40000,
      physicalCapacityGrams: 60000,
      estimatedLitresPer100km: 12.5,
      operationKey: id(),
    };
    await f.call("owner", "fleet.vehicle.update", edit);
    await f.call("owner", "fleet.vehicle.update", edit);
    v = await f.get(made.id);
    assert.equal(Number(v.capacity_grams), 40000);
    assert.equal(Number(v.physical_capacity_grams), 60000);
    const del = { vehicleId: v.id, editToken: v.editToken, operationKey: id() };
    await f.call("owner", "fleet.vehicle.delete", del);
    await f.call("owner", "fleet.vehicle.delete", del);
    v = await f.get(made.id);
    assert.equal(v.active, false);
    await f.run("owner", "fleet.vehicle.update", {
      ...fields(v),
      active: true,
    });
    assert.equal((await f.get(made.id)).active, true);
    const audit = (
      await f.db.query(
        "SELECT action,detail FROM audit_events WHERE target=$1 AND action LIKE 'fleet.vehicle.%'",
        [made.id],
      )
    ).rows;
    assert.equal(audit.length, 4);
    assert.ok(
      audit.find((r) => r.action === "fleet.vehicle.delete").detail
        .retainedHistory,
    );
  } finally {
    await f.db.close();
  }
});
test("VEH30-AUTH: explicit grants work without role escalation; ungranted/revoked staff, customers, drivers, cross-branch are rejected; inactive registry changes need no step-up", async () => {
  const f = await ready();
  try {
    const made = await f.run("owner", "fleet.vehicle.create", body);
    const v = await f.get(made.id);
    for (const who of ["dispatcher", "inventory", "driver", "customer"])
      await assert.rejects(
        () => f.run(who, "fleet.vehicle.update", fields(v)),
        (e: any) => e.status === 403,
      );
    const grant = async (who: string, effect: string) => {
      const view = await f.call("owner", "staff.privileges", {
        userId: f.actors[who].id,
      });
      return f.call("owner", "staff.privileges.save", {
        userId: f.actors[who].id,
        version: view.version,
        changes: [{ privilege: "vehicles.manage", effect }],
        reason: "SANDBOX vehicle privilege acceptance",
      });
    };
    for (const who of ["dispatcher", "inventory"]) {
      await grant(who, "grant");
      await f.call(who, "reauth", { password });
      assert.equal(
        (await f.call(who, "fleet.summary")).canManageVehicles,
        true,
      );
      const created = await f.run(who, "fleet.vehicle.create", {
        ...body,
        label: `SANDBOX ${who} vehicle`,
      });
      await f.run(who, "fleet.vehicle.update", {
        ...fields(await f.get(created.id, who)),
        capacityGrams: 31000,
      });
      assert.ok(
        (await f.call(who, "navigation.access")).allowed.includes("vehicles"),
      );
    }
    await f.db
      .query("UPDATE driver_vehicles SET branch_id='abuja' WHERE id=$1", [v.id])
      .catch(async () => {
        await f.db.query(
          "INSERT INTO branches(id,name) VALUES('abuja','Sandbox Abuja') ON CONFLICT DO NOTHING",
        );
        await f.db.query(
          "UPDATE driver_vehicles SET branch_id='abuja' WHERE id=$1",
          [v.id],
        );
      });
    const other = await f.get(v.id);
    await assert.rejects(
      () => f.run("dispatcher", "fleet.vehicle.update", fields(other)),
      (e: any) => e.status === 403,
    );
    assert.ok(
      !(await f.call("dispatcher", "fleet.summary")).vehicles.some(
        (r: any) => r.id === v.id,
      ),
    );
    await grant("dispatcher", "deny");
    assert.equal(
      (await f.call("dispatcher", "fleet.summary")).canManageVehicles,
      false,
    );
    await assert.rejects(
      () => f.run("dispatcher", "fleet.vehicle.create", body),
      (e: any) => e.code === "PRIVILEGE_REVOKED",
    );
    await f.db.query(
      "UPDATE sessions SET verified_at=now()-interval '6 minutes' WHERE user_id=$1",
      [f.actors.owner.id],
    );
    await f.run("owner", "fleet.vehicle.delete", { vehicleId: other.id, editToken: other.editToken });
    assert.equal((await one(f.db,"SELECT active FROM driver_vehicles WHERE id=$1",[other.id]))!.active,false);

  } finally {
    await f.db.close();
  }
});
test("VEH30-NEGATIVE: stale edits, malformed capacities, forged scope and missing identity cannot change vehicles", async () => {
  const f = await ready();
  try {
    const made = await f.run("owner", "fleet.vehicle.create", body),
      v = await f.get(made.id);
    await f.run("owner", "fleet.vehicle.update", {
      ...fields(v),
      label: "SANDBOX revision two",
    });
    for (const a of ["fleet.vehicle.update", "fleet.vehicle.delete"])
      await assert.rejects(
        () =>
          f.run(
            "owner",
            a,
            a.endsWith("update")
              ? fields(v)
              : { vehicleId: v.id, editToken: v.editToken },
          ),
        (e: any) => e.code === "VEHICLE_CHANGED",
      );
    const cur = await f.get(v.id);
    for (const capacityGrams of [0, -1, 1.1, 10000001])
      await assert.rejects(() =>
        f.run("owner", "fleet.vehicle.update", {
          ...fields(cur),
          capacityGrams,
        }),
      );
    await assert.rejects(() =>
      f.run("owner", "fleet.vehicle.update", {
        ...fields(cur),
        branchId: "abuja",
      }),
    );
    await assert.rejects(() =>
      f.call("owner", "fleet.vehicle.delete", {
        vehicleId: cur.id,
        editToken: cur.editToken,
      }),
    );
    assert.equal((await f.get(v.id)).label, "SANDBOX revision two");
  } finally {
    await f.db.close();
  }
});
test("VEH30-INUSE: an open delivery day or trip blocks edit/delete without changing reservations, measurements or history", async () => {
  const f = await setup();
  try {
    await f.start();
    const v = (await f.call("owner", "fleet.summary")).vehicles.find(
      (v: any) => v.id === f.v.id,
    );
    const before = await f.summary();
    for (const a of ["fleet.vehicle.update", "fleet.vehicle.delete"])
      await assert.rejects(
        () =>
          f.run(
            "owner",
            a,
            a.endsWith("update")
              ? { ...fields(v), active: false }
              : { vehicleId: v.id, editToken: v.editToken },
          ),
        (e: any) => e.code === "VEHICLE_IN_USE",
      );
    assert.deepEqual(await f.summary(), before);
    assert.equal(
      (await one(f.db, "SELECT active FROM driver_vehicles WHERE id=$1", [
        v.id,
      ]))!.active,
      true,
    );
  } finally {
    await f.db.close();
  }
});

test('VEH30-CUSTODY: ended trips with unreconciled gas or products still block deletion and retain their custody records',async()=>{
 const f=await ready();try{for(const kind of ['gas','products']){
 const made=await f.run('owner','fleet.vehicle.create',{...body,label:'SANDBOX held '+kind});const trip=id(),load=id();
 await f.db.query("INSERT INTO driver_trips(id,driver_id,vehicle_id,branch_id,start_odometer,end_odometer,ended_at,location_consent) VALUES($1,$2,$3,'lagos',10,11,now(),false)",[trip,f.actors.driver.id,made.id]);
 if(kind==='gas'){const meter=id();await f.db.query("INSERT INTO bulk_lpg_meters(id,vehicle_id,serial,calibration_reference,calibration_expires_at,recorded_by) VALUES($1,$2,$1,'SANDBOX calibration',now()+interval '1 day',$3)",[meter,made.id,f.actors.owner.id]);await f.db.query("INSERT INTO bulk_lpg_loads(id,trip_id,meter_id,branch_id,loaded_grams,buffer_grams,meter_reading_grams,issued_by,state) VALUES($1,$2,$3,'lagos',1000,1000,0,$4,'held')",[load,trip,meter,f.actors.owner.id]);}
 else await f.db.query("INSERT INTO vehicle_product_loads(id,trip_id,branch_id,product_id,quantity,unit_weight_grams,available,issued_by,evidence,state) VALUES($1,$2,'lagos','hose',1,100,1,$3,'SANDBOX custody','held')",[load,trip,f.actors.owner.id]);
 const v=await f.get(made.id);await assert.rejects(()=>f.run('owner','fleet.vehicle.delete',{vehicleId:v.id,editToken:v.editToken}),(e:any)=>e.code==='VEHICLE_IN_USE');assert.equal((await f.get(v.id)).active,true);assert.equal((await one(f.db,`SELECT state FROM ${kind==='gas'?'bulk_lpg_loads':'vehicle_product_loads'} WHERE id=$1`,[load]))!.state,'held');
 }}finally{await f.db.close();}
});
