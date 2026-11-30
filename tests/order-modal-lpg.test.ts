import test, { after } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { createRequire } from "node:module";
import { build } from "esbuild";
import { phonePaymentFixture } from "./helpers/phone-order-payment-fixture";
import { id, issueSession } from "../apps/web/lib/auth";
import { one } from "../apps/web/lib/db";
import { NextRequest } from "next/server";
import { GET, POST } from "../apps/web/app/api/[action]/route";
async function fixture() {
  const f = await phonePaymentFixture();
  await f.start();
  const p = await f.makePhone();
  await f.http("view", { linkId: p.linkId, token: p.token });
  await f.confirm(p);
  await f.pay(p);
  await f.call("owner", "delivery.coverage.confirm", {
    orderId: p.o.id,
    reason: "Synthetic order-modal actual street review",
  });
  await f.run("dispatcher", "dispatch.assign", {
    orderId: p.o.id,
    driverId: f.actors.driver.id,
    version: (await f.snapshot(p.o.id)).tracking_version,
    prepare: true,
  });
  await f.call("reviewer", "technician.qualify", {
    userId: f.actors.owner.id,
    code: "bulk_lpg_loading",
    evidence: "Synthetic independently documented loading qualification",
    expiresAt: new Date(Date.now() + 86400000).toISOString(),
  });
  await f.db.query(
    "UPDATE bulk_lpg_meters SET calibration_expires_at=now()-interval '1 day' WHERE id=$1",
    [f.meter.id],
  );
  return { ...f, order: await f.snapshot(p.o.id) };
}
test("OMLPG-SCOPE: order-scoped GET returns only its current branch trip and meter; anonymous, customer, foreign branch, malformed IDs and POST are denied", async () => {
  const f = await fixture();
  (globalThis as any).easygasDb = Promise.resolve(f.db);
  try {
    const other = await f.run("owner", "fleet.vehicle.create", {
      branchId: "lagos",
      label: "SYNTHETIC unrelated vehicle",
      capacityGrams: 10000,
      lpgSuitable: true,
    });
    await f.run("owner", "bulk.meter.register", {
      vehicleId: other.id,
      serial: "UNRELATED-" + id(),
      calibrationReference: "Synthetic unrelated calibration",
      calibrationExpiresAt: new Date(Date.now() + 86400000).toISOString(),
    });
    const ctx = { params: Promise.resolve({ action: "bulk.summary" }) },
      url = "http://localhost:3003/api/bulk.summary?orderId=" + f.order.id;
    const req = (who?: string, tail = url) =>
      new NextRequest(tail, {
        headers: who
          ? {
              authorization: "Bearer " + f.actors[who].token,
              "x-easygas-client": "native",
            }
          : {},
      });
    const response = await GET(req("owner"), ctx);
    assert.equal(response.status, 200);
    const value = await response.json();
    assert.equal(value.orderId, f.order.id);
    assert.equal(value.currentTrip.driver_id, f.actors.driver.id);
    assert.equal(value.trips.length, 1);
    assert.equal(value.meters.length, 1);
    assert.equal(value.meters[0].id, f.meter.id);
    assert.deepEqual(
      value.orders.map((o: any) => o.id),
      [f.order.id],
    );
    assert.equal((await f.call("owner", "bulk.summary")).meters.length, 2);
    assert.equal((await GET(req(), ctx)).status, 401);
    assert.equal((await GET(req("customer"), ctx)).status, 403);
    const ownDriver = await GET(req("driver"), ctx);
    assert.equal(ownDriver.status, 200);
    assert.deepEqual((await ownDriver.json()).meters, []);
    const otherDriver = id();
    await f.db.query(
      "INSERT INTO users(id,name,email,password_hash,role,branch_id) SELECT $1,'Other driver',$2,password_hash,'driver','lagos' FROM users WHERE id=$3",
      [otherDriver, otherDriver + "@fixture.invalid", f.actors.driver.id],
    );
    f.actors.otherDriver = {
      id: otherDriver,
      token: await issueSession(f.db, otherDriver),
    };
    assert.equal((await GET(req("otherDriver"), ctx)).status, 404);
    assert.equal(
      (
        await GET(
          req("owner", "http://localhost:3003/api/bulk.summary?orderId=bad"),
          ctx,
        )
      ).status,
      400,
    );
    assert.equal(
      (
        await GET(
          req(
            "owner",
            "http://localhost:3003/api/bulk.summary?orderId=" + id(),
          ),
          ctx,
        )
      ).status,
      404,
    );
    await f.db.query(
      "INSERT INTO branches(id,name) VALUES('foreign-modal','Synthetic foreign branch')",
    );
    const uid = id();
    await f.db.query(
      "INSERT INTO users(id,name,email,password_hash,role,branch_id) SELECT $1,'Foreign manager',$2,password_hash,'manager','foreign-modal' FROM users WHERE id=$3",
      [uid, uid + "@fixture.invalid", f.actors.owner.id],
    );
    f.actors.foreign = { id: uid, token: await issueSession(f.db, uid) };
    assert.equal((await GET(req("foreign"), ctx)).status, 403);
    assert.equal(
      (
        await POST(
          new NextRequest(url, {
            method: "POST",
            headers: {
              authorization: "Bearer " + f.actors.owner.token,
              "x-easygas-client": "native",
              "content-type": "application/json",
            },
            body: JSON.stringify({ orderId: f.order.id }),
          }),
          ctx,
        )
      ).status,
      405,
    );
  } finally {
    delete (globalThis as any).easygasDb;
    await f.db.close?.();
  }
});
const req = createRequire(path.resolve("tests/native-renderer/package.json")),
  React = req("react"),
  { create, act } = req("react-test-renderer");
(globalThis as any).IS_REACT_ACT_ENVIRONMENT = true;
const dir = await fs.mkdtemp(path.join(os.tmpdir(), "easygas-order-lpg-"));
after(() => fs.rm(dir, { recursive: true, force: true }));
const host = path.join(dir, "host.tsx"),
  empty = path.join(dir, "empty.mjs");
await fs.writeFile(
  host,
  `import React from 'react';export const api=(...a)=>globalThis.orderLPGApi(...a);export const money=n=>'NGN '+n/100;export const Notice=({message})=><p role="status">{message}</p>;const Close=React.createContext(null);export const useModalClose=()=>React.useContext(Close);export const Modal=({title,onClose,busy,children})=><Close.Provider value={async()=>onClose()}><section role="dialog" data-busy={busy}><h2>{title}</h2><button disabled={busy} onClick={onClose}>Close</button>{children}</section></Close.Provider>;export const FormInput=p=><input {...p}/>;export const FieldCaption=({children,required})=><span>{children}{required?' (required)':' (optional)'}</span>;export const confirmAction=async()=>globalThis.orderLPGDiscard??true;export const WorkspaceTabs=({tabs,onChange})=><nav>{tabs.map(([id,label])=><button key={id} onClick={()=>onChange(id)}>{label}</button>)}</nav>;export const RecordPages=({children,rows})=>children(rows);export const useAssignmentCandidates=()=>({data:null,loading:false,error:'',refresh:async()=>{}});export const DriverAssignmentChoices=()=>null;`,
);
const names = new Set<string>();
for (const file of [
  "admin-order-details",
  "daily-delivery",
  "order-lpg-setup",
  "operations-completion",
  "lpg-load-issue",
]) {
  const s = await fs.readFile("apps/web/components/" + file + ".tsx", "utf8");
  for (const m of s.matchAll(/import[^;{}]*{([^}]+)}/g))
    for (const n of m[1].split(",")) {
      const name = n
        .trim()
        .replace(/^type\s+/, "")
        .split(/\s+as\s+/)[0];
      if (name) names.add(name);
    }
}
await fs.writeFile(
  empty,
  `const Empty=()=>null;export default Empty;export {${[...names].map((n) => "Empty as " + n).join(",")}};`,
);
await build({
  stdin: {
    contents: `export {default as Order} from './apps/web/components/admin-order-details';export {default as Setup} from './apps/web/components/order-lpg-setup';`,
    resolveDir: process.cwd(),
    loader: "tsx",
  },
  outfile: path.join(dir, "modal.cjs"),
  bundle: true,
  format: "cjs",
  platform: "node",
  jsx: "automatic",
  plugins: [
    {
      name: "host",
      setup(b) {
        b.onResolve({ filter: /^react(\/.*)?$/ }, (a) => ({
          path: req.resolve(a.path),
          external: true,
        }));
        b.onResolve({ filter: /^lucide-react$/ }, () => ({ path: empty }));
        b.onResolve({ filter: /^\.\// }, (a) => {
          if (!a.resolveDir.endsWith("/apps/web/components")) return;
          if (
            [
              "./admin-order-details",
              "./daily-delivery",
              "./order-lpg-setup",
              "./operations-completion",
              "./lpg-load-issue",
            ].includes(a.path)
          )
            return;
          return {
            path: [
              "./ui",
              "./compact-workspace",
              "./field-caption",
              "./password-input",
              "./app-dialog",
              "./driver-assignment",
            ].includes(a.path)
              ? host
              : empty,
          };
        });
      },
    },
  ],
});
const { Order, Setup } = req(path.join(dir, "modal.cjs"));
const button = (tree: any, label: string) =>
  tree.root
    .findAllByType("button")
    .find((n: any) => n.props["aria-label"] === label || n.children.join("") === label);
const text = (tree: any) => JSON.stringify(tree.toJSON());
const OriginalFormData = globalThis.FormData;
class Fields {
  values: any;
  constructor(form: any) {
    this.values = form.values;
  }
  get(key: string) {
    return this.values[key] ?? null;
  }
}
async function submit(tree: any, extra: any) {
  const form = tree.root.findByType("form"),
    values: any = {};
  for (const n of form.findAll((n) =>
    ["input", "select", "textarea"].includes(n.type as string),
  ))
    if (n.props.name)
      values[n.props.name] = n.props.value ?? n.props.defaultValue ?? "";
  Object.assign(values, extra);
  (globalThis as any).FormData = Fields;
  try {
    await act(async () =>
      form.props.onSubmit({ preventDefault() {}, currentTarget: { values } }),
    );
  } finally {
    globalThis.FormData = OriginalFormData;
  }
}
test("OMLPG-JOURNEY: retired meter/load links open current daily delivery in one modal without issuing custody writes",async()=>{
 const {setup}=await import('./helpers/daily-delivery-fixture');const f=await setup();let tree:any;const calls:any[]=[];try{await f.start();const o=await f.make();await f.assign(o);const order=await f.snapshot(o.id);(globalThis as any).orderLPGApi=async(a:string,d?:any)=>{calls.push({a,d});const [name,qs]=a.split('?');return f.call('owner',name,d??Object.fromEntries(new URLSearchParams(qs)));};
 for(const initialAction of ['meter-calibration','lpg-load']){await act(async()=>{tree=create(React.createElement(Order,{order,user:{id:f.actors.owner.id,role:'owner'},initialAction,onChanged(){},onClose(){}}));});assert.equal(tree.root.findAllByProps({role:'dialog'}).length,1);assert.match(text(tree),/Today’s delivery day/);assert(!button(tree,'Renew meter calibration'));assert(!button(tree,'Issue LPG load'));assert.equal(calls.filter(c=>c.d).length,0);assert(calls.every(c=>!c.a.startsWith('bulk.')));await act(async()=>tree.unmount());tree=null;}
 assert.equal(Number((await one(f.db,'SELECT count(*) n FROM bulk_lpg_loads'))!.n),0);assert.equal(Number((await f.summary()).committed_grams),6000);
 }finally{if(tree)await act(async()=>tree.unmount());await f.db.close?.();}
});

test("OMLPG-RETRY: daily setup read failure remains in the order modal, retries safely and never falls back to a meter/load mutation",async()=>{
 let tree:any,reads=0;const writes:any[]=[];const order={id:'order',reference:'Synthetic daily retry',branch_id:'lagos',driver_id:'driver',tracking_version:1,status:'assigned',gas_lines:[{grams:6000}],items:[]};(globalThis as any).orderLPGApi=async(a:string,d?:any)=>{if(d){writes.push(a);throw Error('Unexpected mutation');}if(a.startsWith('daily.summary')){if(++reads===1)throw Error('Synthetic day read interrupted');return {runs:[]};}if(a.startsWith('dispatch.vehicle.options'))return {drivers:[],vehicles:[]};throw Error('Unexpected '+a);};try{await act(async()=>{tree=create(React.createElement(Order,{order,user:{role:'owner',id:'owner'},initialAction:'meter-calibration',onChanged(){},onClose(){}}));});assert.match(text(tree),/Synthetic day read interrupted/);assert.equal(tree.root.findAllByProps({role:'dialog'}).length,1);assert(!button(tree,'Renew meter calibration'));await act(async()=>button(tree,'Refresh day records').props.onClick());assert.equal(reads,2);assert.doesNotMatch(text(tree),/Synthetic day read interrupted/);assert.equal(writes.length,0);assert(!tree.root.findAllByType('input').some((n:any)=>n.props.name==='meterReadingGrams'||n.props.name==='calibrationReference'));}finally{if(tree)await act(async()=>tree.unmount());}
});

test("OMLPG-STALE: late old-order reads cannot expose its meter in a new order; failed reads stay retryable and manager/finance cannot renew calibration", async () => {
  let tree: any;
  const reads: any[] = [],
    base = {
      id: "first",
      reference: "First",
      driver_id: "driver",
      branch_id: "lagos",
      tracking_version: 1,
      gas_lines: [{ grams: 6000 }],
    },
    props = {
      order: base,
      user: { role: "owner" },
      mode: "calibration",
      onAction() {},
      onSaved() {},
      onPendingChange() {},
    };
  (globalThis as any).orderLPGApi = () =>
    new Promise((resolve, reject) => reads.push({ resolve, reject }));
  try {
    await act(async () => {
      tree = create(React.createElement(Setup, props));
    });
    await act(async () =>
      tree.update(
        React.createElement(Setup, {
          ...props,
          order: { ...base, id: "second", reference: "Second" },
        }),
      ),
    );
    await act(async () =>
      reads[0].resolve({
        orderId: "first",
        enabled: true,
        currentTrip: {
          id: "old",
          branch_id: "lagos",
          driver_id: "driver",
          vehicle_id: "old-vehicle",
        },
        meters: [{ id: "old-meter", vehicle_id: "old-vehicle", active: true }],
        loads: [],
      }),
    );
    assert.doesNotMatch(text(tree), /old-meter|old-vehicle/);
    assert.equal(tree.root.findAllByType("form").length, 0);
    await act(async () =>
      reads[1].reject(Error("Synthetic scoped read unavailable")),
    );
    assert.match(text(tree), /scoped read unavailable/);
    assert.equal(button(tree, "Refresh gas readiness").props.disabled, false);
    await act(async () =>
      button(tree, "Refresh gas readiness").props.onClick(),
    );
    await act(async () =>
      reads[2].resolve({
        orderId: "second",
        enabled: true,
        currentTrip: {
          id: "trip",
          branch_id: "lagos",
          driver_id: "driver",
          vehicle_id: "van",
        },
        meters: [],
        loads: [],
      }),
    );
    assert.match(text(tree), /no active registered meter/);
    await act(async () =>
      tree.update(
        React.createElement(Setup, {
          ...props,
          order: { ...base, id: "second" },
          user: { role: "manager" },
        }),
      ),
    );
    assert.match(text(tree), /Business Owner must renew/);
    assert.equal(tree.root.findAllByType("form").length, 0);
  } finally {
    if (tree) await act(async () => tree.unmount());
  }
});

test("OMLPG-GUARDS: modal actions retain current owner verification, independent qualification, expired-meter and active-custody renewal protections", async () => {
  const f = await fixture();
  try {
    const data = await f.call("owner", "bulk.summary", { orderId: f.order.id }),
      m = data.meters[0];
    const renewal = {
      meterId: m.id,
      expectedCalibrationExpiresAt: new Date(
        m.calibration_expires_at,
      ).toISOString(),
      expectedCalibrationReference: m.calibration_reference,
      calibrationReference: "Synthetic genuine fixture renewed calibration",
      calibrationExpiresAt: new Date(Date.now() + 86400000).toISOString(),
      reason: "Synthetic independently reviewed calibration evidence",
    };
    await assert.rejects(
      () =>
        f.run("owner", "bulk.meter.recalibrate", {
          ...renewal,
          orderContext: {
            orderId: f.order.id,
            tripId: data.currentTrip.id,
            version: f.order.tracking_version + 1,
          },
        }),
      /changed/,
    );
    await assert.rejects(
      () =>
        f.run("owner", "bulk.meter.recalibrate", {
          ...renewal,
          orderContext: {
            orderId: f.order.id,
            tripId: id(),
            version: f.order.tracking_version,
          },
        }),
      /changed/,
    );
    await assert.rejects(
      () => f.run("inventory", "bulk.meter.recalibrate", renewal),
      /permission/,
    );
    await f.db.query(
      "UPDATE sessions SET verified_at=now()-interval '1 day' WHERE user_id=$1",
      [f.actors.owner.id],
    );
    await assert.rejects(
      () => f.run("owner", "bulk.meter.recalibrate", renewal),
      /[Vv]erif/,
    );
    await f.call("owner", "reauth", { password: "Tracking-fixture-only-123!" });
    await f.db.query(
      "UPDATE technician_qualifications SET expires_at=now()-interval '1 day' WHERE user_id=$1 AND code='bulk_lpg_metering'",
      [f.actors.owner.id],
    );
    await assert.rejects(
      () => f.run("owner", "bulk.meter.recalibrate", renewal),
      /qualification/,
    );
    await f.db.query(
      "UPDATE technician_qualifications SET expires_at=now()+interval '1 day' WHERE user_id=$1 AND code='bulk_lpg_metering'",
      [f.actors.owner.id],
    );
    const issue = {
      tripId: data.currentTrip.id,
      meterId: m.id,
      grams: 10000,
      meterReadingGrams: 100000,
      orderIds: [f.order.id],
      reason: "Synthetic physically measured fixture load",
    };
    await assert.rejects(
      () => f.run("owner", "bulk.load.issue", issue),
      /calibrat/,
    );
    await f.run("owner", "bulk.meter.recalibrate", renewal);
    await assert.rejects(
      () =>
        f.run("owner", "bulk.load.issue", {
          ...issue,
          orderContext: {
            orderId: f.order.id,
            tripId: data.currentTrip.id,
            version: f.order.tracking_version + 1,
          },
        }),
      /order changed/,
    );
    await f.run("owner", "bulk.load.issue", issue);
    const fresh = (
      await f.call("owner", "bulk.summary", { orderId: f.order.id })
    ).meters[0];
    await assert.rejects(
      () =>
        f.run("owner", "bulk.meter.recalibrate", {
          ...renewal,
          expectedCalibrationExpiresAt: new Date(
            fresh.calibration_expires_at,
          ).toISOString(),
          expectedCalibrationReference: fresh.calibration_reference,
        }),
      /Reconcile existing meter custody/,
    );
    assert.equal(
      Number(
        (await one(
          f.db,
          "SELECT count(*) n FROM bulk_lpg_loads WHERE trip_id=$1",
          [data.currentTrip.id],
        ))!.n,
      ),
      1,
    );
  } finally {
    await f.db.close?.();
  }
});
test("OMLPG-DRAFT: closing a retired load deep link during a pending daily read stays closed and cannot issue a hidden load",async()=>{
 let tree:any,resolve:any,changed=0;const writes:any[]=[];(globalThis as any).orderLPGApi=async(a:string,d?:any)=>{if(d)writes.push(a);if(a.startsWith('daily.summary'))return new Promise(r=>resolve=r);return {drivers:[],vehicles:[]};};function Parent(){const [open,setOpen]=React.useState(true);return open?React.createElement(Order,{order:{id:'order',reference:'Synthetic late read',branch_id:'lagos',status:'assigned',gas_lines:[{grams:6000}],items:[]},user:{role:'owner',id:'owner'},initialAction:'lpg-load',onChanged(){changed++;},onClose(){setOpen(false);}}):null;}try{await act(async()=>{tree=create(React.createElement(Parent));});assert.equal(tree.root.findAllByProps({role:'dialog'}).length,1);assert(!button(tree,'Issue LPG load'));await act(async()=>button(tree,'Close').props.onClick());await act(async()=>resolve({runs:[]}));assert.equal(tree.root.findAllByProps({role:'dialog'}).length,0);assert.equal(changed,0);assert.equal(writes.length,0);}finally{if(tree)await act(async()=>tree.unmount());}
});
