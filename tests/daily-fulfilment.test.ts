import test from "node:test";
import assert from "node:assert/strict";
import { setup } from "./helpers/daily-delivery-fixture";
import { id } from "../apps/web/lib/auth";
import { lagosDate } from "../packages/business-rules/src/dispatch-centre";
import { dailyDriverStep } from "../packages/business-rules/src/daily-driver-guide";
test("DF29-QUEUE: only eligible due paid gas orders are ready; assignment remains explicit and atomically reserves once", async () => {
  const f = await setup();
  try {
    await f.start();
    const o = await f.make();
    await f.db.query("UPDATE orders SET delivery_date=$1 WHERE id=$2", [
      lagosDate(),
      o.id,
    ]);
    let view = await f.call("owner", "daily.fulfilment");
    assert.equal(view.automaticAssignment, false);
    let row = view.queue.find((x: any) => x.id === o.id);
    assert(row, row);
    assert.equal(row.ready, true, JSON.stringify(row));
    assert.equal((await f.snapshot(o.id)).driver_id, null);
    const input = {
      orderId: o.id,
      runId: view.run.id,
      version: row.version,
      operationKey: id(),
    };
    await f.call("owner", "dispatch.assignToday", input);
    await f.call("owner", "dispatch.assignToday", input);
    assert.equal(Number((await f.summary()).committed_grams), 6000);
    assert.equal((await f.snapshot(o.id)).driver_id, f.actors.driver.id);
    assert(
      !(await f.call("owner", "daily.fulfilment")).queue.some(
        (x: any) => x.id === o.id,
      ),
    );
    const unpaid = await f.make();
    await f.db.query(
      "UPDATE orders SET delivery_date=$1,payment_status='unpaid' WHERE id=$2",
      [lagosDate(), unpaid.id],
    );
    view = await f.call("owner", "daily.fulfilment");
    assert.equal(view.queue.find((x: any) => x.id === unpaid.id).ready, false);
  } finally {
    await f.db.close?.();
  }
});
test("DF29-ALERTS: deduplicated unaccepted, pending evidence and low-gas alerts never assign, invent measurements or complete delivery", async (t) => {
  const f = await setup();
  try {
    await f.start();
    const o = await f.make();
    await f.db.query("UPDATE orders SET delivery_date=$1 WHERE id=$2", [
      lagosDate(),
      o.id,
    ]);
    const view = await f.call("owner", "daily.fulfilment");
    await f.run("owner", "dispatch.assignToday", {
      orderId: o.id,
      runId: view.run.id,
      version: (await f.snapshot(o.id)).tracking_version,
    });
    await f.db.query(
      "UPDATE delivery_attempts SET created_at=now()-interval '11 minutes' WHERE order_id=$1",
      [o.id],
    );
    let first = await f.run("owner", "daily.followup", { branch: "lagos" });
    assert.equal(first.created, 1);
    assert.equal(
      Number(
        (
          await f.db.query(
            "SELECT count(*) n FROM notifications WHERE title='Delivery follow-up'",
          )
        ).rows[0].n,
      ),
      2,
    );
    assert.equal(
      (await f.run("owner", "daily.followup", { branch: "lagos" })).created,
      0,
    );
    assert.equal((await f.snapshot(o.id)).status, "assigned");
    await f.run("driver", "dispatch.respond", {
      orderId: o.id,
      version: (await f.snapshot(o.id)).tracking_version,
      decision: "acknowledged",
    });
    assert(
      !(await f.call("owner", "daily.fulfilment")).alerts.some(
        (a: any) => a.kind === "daily_unaccepted",
      ),
    );
    await f.arrive(o);
    await f.run("driver", "daily.refill.record", {
      orderId: o.id,
      version: (await f.snapshot(o.id)).tracking_version,
      readings: [{ beforeKg: 10, afterKg: 16 }],
    });
    t.mock.timers.enable({ apis: ["Date"], now: Date.now() + 11 * 60 * 1000 });
    assert(
      (await f.call("owner", "daily.fulfilment")).alerts.some(
        (a: any) => a.kind === "daily_evidence",
      ),
    );
    await f.run("owner", "daily.followup", { branch: "lagos" });
    assert.equal(
      (await f.run("owner", "daily.followup", { branch: "lagos" })).created,
      0,
    );
    assert.equal((await f.snapshot(o.id)).status, "out_for_delivery");
    // Additional QA orders consume capacity through real assignments, not artificial stock writes.
    for (const kg of [50, 35]) {
      const next = await f.make(kg);
      await f.db.query("UPDATE orders SET delivery_date=$1 WHERE id=$2", [
        lagosDate(),
        next.id,
      ]);
      await f.run("owner", "dispatch.assignToday", {
        orderId: next.id,
        runId: view.run.id,
        version: (await f.snapshot(next.id)).tracking_version,
      });
    }
    assert(
      (await f.call("owner", "daily.fulfilment")).alerts.some(
        (a: any) => a.kind === "daily_low_gas",
      ),
    );
    assert.equal(
      (await f.run("owner", "daily.followup", { branch: "lagos" })).created,
      1,
    );
    assert.equal(
      (await f.run("owner", "daily.followup", { branch: "lagos" })).created,
      0,
    );
  } finally {
    await f.db.close?.();
  }
});
test("DF29-SECURITY: customer/driver/foreign branch, forged scope and incomplete evidence fail closed", async () => {
  const f = await setup();
  try {
    for (const role of ["customer", "driver"])
      for (const action of ["daily.fulfilment", "daily.followup"])
        await assert.rejects(() => f.run(role, action, { branch: "lagos" }));
    await assert.rejects(() =>
      f.call("dispatcher", "daily.fulfilment", { branch: "abuja" }),
    );
    await assert.rejects(() =>
      f.call("owner", "daily.fulfilment", { branch: "lagos", driverId: id() }),
    );
    await f.call("owner", "staff.privileges.save", {
      reason: "Synthetic QA dispatch permission restriction",
      userId: f.actors.dispatcher.id,
      version: 0,
      changes: [{ privilege: "dispatch.manage", effect: "deny" }],
    });
    await assert.rejects(() => f.call("dispatcher", "daily.fulfilment"));
    await assert.rejects(() => f.run("dispatcher", "daily.followup"));
    await f.start();
    const o = await f.make();
    await f.assign(o);
    await f.arrive(o);
    await assert.rejects(() =>
      f.run("driver", "driver.complete", {
        orderId: o.id,
        version: (o as any).tracking_version,
        handover: true,
      }),
    );
    assert.equal((await f.snapshot(o.id)).status, "out_for_delivery");
  } finally {
    await f.db.close?.();
  }
});
test("DF29-GUIDE: authoritative state exposes one next step and never skips measured refill or verified photo", () => {
  let o: any = {
    status: "assigned",
    attempt: { state: "assigned" },
    daily_run: { supplied_grams: 0, photo_ready: false },
  };
  assert.equal(dailyDriverStep(o).key, "accept");
  assert.equal(dailyDriverStep(o, "acknowledged").key, "start");
  o.status = "out_for_delivery";
  o.attempt.state = "picked_up";
  assert.equal(dailyDriverStep(o).key, "arrive");
  o.attempt.state = "arrived";
  assert.equal(dailyDriverStep(o).key, "weigh");
  o.daily_run.supplied_grams = 6000;
  assert.equal(dailyDriverStep(o).key, "photo");
  o.daily_run.photo_ready = true;
  assert.equal(dailyDriverStep(o).key, "complete");
  o.status = "delivered";
  assert.equal(dailyDriverStep(o).key, "done");
});

test("DF29-RECIPIENTS: dispatch access revoked means no new private office follow-up notice", async () => {
  const f = await setup();
  try {
    await f.start();
    const o = await f.make(),
      run = await f.summary();
    await f.run("owner", "dispatch.assignToday", {
      orderId: o.id,
      runId: run.id,
      version: (await f.snapshot(o.id)).tracking_version,
    });
    await f.db.query(
      "UPDATE delivery_attempts SET created_at=now()-interval '11 minutes' WHERE order_id=$1",
      [o.id],
    );
    await f.call("owner", "staff.privileges.save", {
      userId: f.actors.dispatcher.id,
      version: 0,
      reason: "Synthetic QA revoke private dispatch access",
      changes: [{ privilege: "dispatch.manage", effect: "deny" }],
    });
    await f.run("owner", "daily.followup", { branch: "lagos" });
    assert.equal(
      Number(
        (
          await f.db.query(
            "SELECT count(*) n FROM notifications WHERE user_id=$1 AND title='Delivery follow-up'",
            [f.actors.dispatcher.id],
          )
        ).rows[0].n,
      ),
      0,
    );
    assert.equal(
      Number(
        (
          await f.db.query(
            "SELECT count(*) n FROM notifications WHERE user_id=$1 AND title='Delivery follow-up'",
            [f.actors.owner.id],
          )
        ).rows[0].n,
      ),
      1,
    );
  } finally {
    await f.db.close?.();
  }
});
