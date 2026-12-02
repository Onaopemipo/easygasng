import test,{after} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import {createRequire} from 'node:module';
import {build} from 'esbuild';
import {driverLoadReadiness,driverLoadScope} from '../packages/business-rules/src/driver-load-readiness';
import {phonePaymentFixture} from './helpers/phone-order-payment-fixture';
const order={legacy_lpg:true,id:'order',driver_id:'driver',branch_id:'lagos',tracking_version:4,gas_lines:[{id:'line',grams:12500}]};
const load={id:'load',trip_id:'trip',driver_id:'driver',branch_id:'lagos',state:'active',acknowledged_by:'driver',allocations:[{order_id:'order',grams:12500,state:'allocated'}]};
test('DLREADY-SCOPE: missing, issued and confirmed loads remain distinct; foreign trip/driver/branch, wrong quantity and held custody never enable departure',()=>{
 assert.equal(driverLoadReadiness(order,'trip',{required:true,loads:[]}).state,'missing');
 assert.equal(driverLoadReadiness(order,'trip',{required:true,loads:[{...load,state:'issued',acknowledged_by:null}]}).state,'confirm');
 assert.equal(driverLoadReadiness(order,'trip',{required:true,loads:[load]}).state,'ready');
 for(const changed of [{...load,trip_id:'other'},{...load,driver_id:'other'},{...load,branch_id:'other'},{...load,state:'held'},{...load,acknowledged_by:'other'},{...load,allocations:[{...load.allocations[0],grams:6000}]},{...load,allocations:[{...load.allocations[0],state:'returned'}]}])
  assert.notEqual(driverLoadReadiness(order,'trip',{required:true,loads:[changed]}).state,'ready');
 assert.equal(driverLoadReadiness(order,null,{required:true,loads:[load]}).state,'missing');
 assert.notEqual(driverLoadScope(order,'trip'),driverLoadScope({...order,tracking_version:5},'trip'));
 assert.equal(driverLoadReadiness({...order,gas_lines:[]},null,null).state,'ready');
});
const req=createRequire(path.resolve('tests/native-renderer/package.json')),React=req('react'),{create,act}=req('react-test-renderer');
(globalThis as any).IS_REACT_ACT_ENVIRONMENT=true;
const dir=await fs.mkdtemp(path.join(os.tmpdir(),'easygas-load-readiness-'));after(()=>fs.rm(dir,{recursive:true,force:true}));
const host=path.join(dir,'host.tsx');await fs.writeFile(host,`import React from 'react';export const View='View',Switch='Switch',Card='Card',Copy='Copy',Title='Title';export const Button=({label,...props})=><button {...props}>{label}</button>;`);
await build({entryPoints:['apps/mobile/DriverLoadReadiness.tsx'],outfile:path.join(dir,'readiness.cjs'),bundle:true,platform:'node',format:'cjs',jsx:'automatic',plugins:[{name:'native-host',setup(b){b.onResolve({filter:/^react(\/.*)?$/},a=>({path:req.resolve(a.path),external:true}));b.onResolve({filter:/^(react-native|\.\/CustomerUI)$/},()=>({path:host}));}}]});
const Readiness=req(path.join(dir,'readiness.cjs')).default;
const button=(tree:any,label:string)=>tree.root.findAllByType('button').find((b:any)=>b.children[0]===label);
test('DLREADY-UI: current missing-load guidance opens load confirmation, retry fails closed and confirmed server custody enables the next step',async()=>{
 let resolve:any,reviews=0;const changes:any[]=[];let tree:any;
 const api=()=>new Promise(r=>resolve=r),onChange=(v:any)=>changes.push(v),props={api,order,tripId:'trip',onChange,onReviewLoad:()=>reviews++};
 await act(async()=>{tree=create(React.createElement(Readiness,props));});
 try{
  assert.equal(changes.at(-1).ready,false);assert.equal(button(tree,'Refresh gas readiness').props.disabled,true);
  await act(async()=>resolve({required:true,loads:[]}));assert.match(JSON.stringify(tree.toJSON()),/12.5 kg order/);
  await act(async()=>button(tree,'Open vehicle gas load').props.onPress());assert.equal(reviews,1);
  await act(async()=>button(tree,'Refresh gas readiness').props.onPress());assert.equal(changes.at(-1).ready,false);
  await act(async()=>resolve({required:true,loads:[{...load,state:'issued',acknowledged_by:null}]}));assert.equal(changes.at(-1).ready,false);assert.match(JSON.stringify(tree.toJSON()),/confirm receipt/);
  await act(async()=>button(tree,'Refresh gas readiness').props.onPress());await act(async()=>resolve({required:true,loads:[load]}));assert.equal(changes.at(-1).ready,true);
  assert.equal(button(tree,'Open vehicle gas load'),undefined);
 }finally{await act(async()=>tree.unmount());}
});
test('DLREADY-LATE: a late result from an old order cannot enable a newly selected assignment',async()=>{
 const pending:any[]=[],changes:any[]=[];let tree:any;const api=()=>new Promise(r=>pending.push(r)),onChange=(v:any)=>changes.push(v),props={api,order,tripId:'trip',onChange,onReviewLoad:()=>{}};
 await act(async()=>{tree=create(React.createElement(Readiness,props));});
 try{await act(async()=>tree.update(React.createElement(Readiness,{...props,order:{...order,id:'new-order'}})));const count=changes.length;
  await act(async()=>pending[0]({required:true,loads:[load]}));assert.equal(changes.length,count);assert.equal(changes.at(-1).ready,false);
  await act(async()=>pending[1]({required:true,loads:[]}));assert.equal(changes.at(-1).ready,false);
 }finally{await act(async()=>tree.unmount());}
});
test('DLREADY-TIMEOUT: a hanging custody read becomes retryable without enabling departure',async(ctx)=>{
 ctx.mock.timers.enable({apis:['setTimeout']});const changes:any[]=[];let tree:any;
 try{await act(async()=>{tree=create(React.createElement(Readiness,{api:()=>new Promise(()=>{}),order,tripId:'trip',onChange:(v:any)=>changes.push(v),onReviewLoad:()=>{}}));});
  await act(async()=>ctx.mock.timers.tick(15001));assert.match(JSON.stringify(tree.toJSON()),/Could not verify/);assert.equal(changes.at(-1).ready,false);assert.equal(button(tree,'Refresh gas readiness').props.disabled,false);
 }finally{if(tree)await act(async()=>tree.unmount());ctx.mock.timers.reset();}
});
test('DLREADY-CANONICAL: acceptance succeeds without gas custody; departure remains blocked until independently issued and driver-confirmed measured load exists',async()=>{
 const f=await phonePaymentFixture();try{const trip=await f.start(),p=await f.makePhone();await f.http('view',{linkId:p.linkId,token:p.token});await f.confirm(p);await f.pay(p);
  await f.call('owner','delivery.coverage.confirm',{orderId:p.o.id,reason:'Synthetic readiness test reviewed address'});
  await f.run('dispatcher','dispatch.assign',{orderId:p.o.id,driverId:f.actors.driver.id,version:(await f.snapshot(p.o.id)).tracking_version,prepare:true,reason:'Synthetic readiness test assignment'});
  await f.ack(p.o);const o=(await f.call('driver','orders',{id:p.o.id}))[0];assert.equal(driverLoadReadiness(o,trip.id,await f.call('driver','bulk.summary')).state,'missing');
  await assert.rejects(()=>f.run('driver','driver.depart',{orderId:o.id,version:o.tracking_version,manifest:o.manifest,loadConfirmed:true}),/measured vehicle LPG load/);
  assert.equal((await f.snapshot(o.id)).status,'assigned');
  const issued=await f.run('inventory','bulk.load.issue',{tripId:trip.id,meterId:f.meter.id,grams:10000,meterReadingGrams:100000,orderIds:[o.id],reason:'Synthetic independently observed loading'});
  assert.equal(driverLoadReadiness(o,trip.id,await f.call('driver','bulk.summary')).state,'confirm');
  await f.run('driver','bulk.load.acknowledge',{loadId:issued.id,version:1,returnGrams:10000,meterReadingGrams:100000,reason:'Synthetic driver independently checked observed load'});
  assert.equal(driverLoadReadiness(o,trip.id,await f.call('driver','bulk.summary')).state,'ready');
  await f.run('driver','driver.depart',{orderId:o.id,version:o.tracking_version,manifest:o.manifest,loadConfirmed:true});assert.equal((await f.snapshot(o.id)).status,'out_for_delivery');
 }finally{await f.db.close?.();}
});
test('LOCAL02-DAILY: normal one-vehicle assignments wait for the office, use the canonical daily reservation and stop after closure without opening legacy GPS or load tools',async()=>{
 let calls=0;const changes:any[]=[];const api=async()=>{calls++;return {loads:[]};};const onChange=(r:any)=>changes.push(r);let tree:any;const normal={...order,legacy_lpg:false};
 await act(async()=>{tree=create(React.createElement(Readiness,{api,order:normal,tripId:'trip',onChange,onReviewLoad:()=>{throw new Error('No legacy tools in daily flow');}}));});
 try{
  assert.match(JSON.stringify(tree.toJSON()),/Waiting for the office/);assert.equal(changes.at(-1).ready,false);assert.equal(calls,0);
  const daily={...normal,daily_run:{run_id:'daily-run',state:'active',allocation_state:'allocated',grams:12500,supplied_grams:0}};
  await act(async()=>tree.update(React.createElement(Readiness,{api,order:daily,tripId:'trip',onChange,onReviewLoad:()=>{}})));assert.equal(changes.at(-1).ready,true);assert.equal(tree.toJSON(),null);assert.equal(calls,0);
  await act(async()=>tree.update(React.createElement(Readiness,{api,order:{...daily,daily_run:{...daily.daily_run,state:'closed'}},tripId:'trip',onChange,onReviewLoad:()=>{}})));assert.equal(changes.at(-1).ready,false);assert.equal(calls,0);
 }finally{await act(async()=>tree.unmount());}
});
