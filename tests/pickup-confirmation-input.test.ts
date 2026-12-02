import test, { after } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs/promises";
import path from "node:path";
import os from "node:os";
import { createRequire } from "node:module";
import { build } from "esbuild";
import { fixture } from "./helpers/order-tracking-fixture";
import { id } from "../apps/web/lib/auth";
const req = createRequire(path.resolve("tests/native-renderer/package.json")),
  React = req("react"),
  { create, act } = req("react-test-renderer");
(globalThis as any).IS_REACT_ACT_ENVIRONMENT = true;
const dir = await fs.mkdtemp(path.join(os.tmpdir(), "easygas-pickup-input-"));
after(() => fs.rm(dir, { recursive: true, force: true }));
// SEAM-08 approved scope amendment: routine typed pickup note becomes explicit load confirmation + atomic departure.
const stub=path.join(dir,"host.tsx");
await fs.writeFile(stub,`import React from 'react';export const View=({children})=><section>{children}</section>;export const Copy=({children})=><p>{children}</p>;export const Switch=p=><input {...p}/>;export const Button=p=><button {...p}/>;`);
await build({entryPoints:["apps/mobile/DriverDeparture.tsx"],outfile:path.join(dir,"field.cjs"),bundle:true,format:"cjs",platform:"node",jsx:"automatic",plugins:[{name:"host",setup(b){b.onResolve({filter:/^react(\/.*)?$/},a=>({path:req.resolve(a.path),external:true}));b.onResolve({filter:/^(react-native|\.\/CustomerUI)$/},()=>({path:stub}));}}]});
const Form=req(path.join(dir,"field.cjs")).default;
test("PICKUP-INPUT: SEAM-08 explicit load confirmation replaces routine note; exact manifest and parent offline/revoked/acceptance gates remain",async()=>{
 const calls:any[]=[];const order={id:"synthetic",tracking_version:2,manifest:{items:[],gas:[{grams:6000}],serials:[]}};
 let tree:any;await act(async()=>{tree=create(React.createElement(Form,{order,disabled:false,onStart:(p:any)=>calls.push(p)}));});
 assert.equal(tree.root.findByType("button").props.disabled,true);
 await act(async()=>tree.root.findByType("input").props.onValueChange(true));
 await act(async()=>tree.root.findByType("button").props.onPress());
 assert.deepEqual(calls,[{orderId:order.id,version:2,manifest:order.manifest,loadConfirmed:true}]);
 await act(async()=>tree.update(React.createElement(Form,{order,disabled:true,onStart:()=>{}})));
 assert.equal(tree.root.findByType("button").props.disabled,true);
 const source=await fs.readFile("apps/mobile/DriverWorkspace.tsx","utf8");
 assert.match(source,/<DriverDeparture/);assert.match(source,/!connected/);assert.match(source,/revoked/);assert.match(source,/response !== "acknowledged"/);
 await act(async()=>tree.unmount());
});
test("PICKUP-GUARD: admin Start delivery rejects missing pickup; separate driver acceptance and complete current-manifest pickup allow departure without skipping either step", async () => {
  const f = await fixture();
  try {
    const o = await f.assigned();
    await f.call("driver", "driver.restrict", {});
    const transition = {
      id: o.id,
      version: o.tracking_version,
      status: "out_for_delivery",
      note: "Synthetic confirmed departure",
      operationKey: id(),
    };
    await assert.rejects(
      () => f.call("owner", "order.transition", transition),
      /Confirm the complete pickup manifest before dispatch/,
    );
    await f.call("driver", "dispatch.respond", {
      orderId: o.id,
      version: o.tracking_version,
      decision: "acknowledged",
      operationKey: id(),
    });
    let current = (await f.call("driver", "orders", { active: "1" }))[0];
    await f.call("driver", "delivery.pickup", {
      orderId: o.id,
      version: current.tracking_version,
      manifest: current.manifest,
      reason: "Synthetic actual pickup confirmation",
      operationKey: id(),
    });
    current = (await f.call("driver", "orders", { active: "1" }))[0];
    assert.equal(current.attempt.state, "picked_up");
    await f.call("owner", "order.transition", {
      ...transition,
      version: current.tracking_version,
      operationKey: id(),
    });
    assert.equal(
      (await f.call("driver", "orders", { active: "1" }))[0].status,
      "out_for_delivery",
    );
  } finally {
    await f.db.close?.();
  }
});
