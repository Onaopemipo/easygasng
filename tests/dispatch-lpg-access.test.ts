import {reviewedCurrentSourceHash} from "../scripts/lib/reviewed-current-source.mjs";
import test, {after} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import os from 'node:os';
import {createRequire} from 'node:module';
import {build} from 'esbuild';
import {createHash} from 'node:crypto';
import {reviewedDispatchLPGAccessHash} from '../scripts/lib/reviewed-dispatch-lpg-access-source.mjs';
const req=createRequire(path.resolve('tests/native-renderer/package.json')), React=req('react'), {create,act}=req('react-test-renderer');
(globalThis as any).IS_REACT_ACT_ENVIRONMENT=true;
const temp=await fs.mkdtemp(path.join(os.tmpdir(),'easygas-lpg-access-'));
after(()=>fs.rm(temp,{recursive:true,force:true}));
await fs.writeFile(path.join(temp,'host.tsx'),`import React from 'react';export const api=(...args)=>globalThis.lpgAccessApi(...args);export const Notice=({message})=><p role="alert">{message}</p>;`);
await build({entryPoints:['apps/web/components/lpg-setup-access.tsx'],outfile:path.join(temp,'test.cjs'),bundle:true,platform:'node',format:'cjs',jsx:'automatic',plugins:[{name:'host',setup(b){b.onResolve({filter:/^react(\/.*)?$/},a=>({path:req.resolve(a.path),external:true}));b.onResolve({filter:/^\.\/ui$/},()=>({path:path.join(temp,'host.tsx')}));}}]});
const {LPGSetupAccess,TripLPGOrders}=req(path.join(temp,'test.cjs'));
const text=(t:any)=>JSON.stringify(t.toJSON());
const props={trip:{id:'T1',driver_id:'D1',branch_id:'lagos',ended_at:null},user:{id:'M1',role:'manager',branch_id:'lagos'}};
test('LPGACCESS-ROLE: Service Manager has an explicit view-only explanation at all three entry surfaces; finance and driver guidance does not grant calibration or load permissions',async()=>{
 let t:any;
 for(const [role,expected] of [['manager',/Service Manager: LPG records are view only/],['finance',/qualification is current/],['driver',/confirm its actual receipt/]]){
  await act(async()=>{t=create(React.createElement(LPGSetupAccess,{role}));}); assert.match(text(t),expected);assert.equal(t.root.findAllByType('form').length,0);await act(async()=>t.unmount());
 }
 await act(async()=>{t=create(React.createElement(LPGSetupAccess,{role:'owner'}));});assert.equal(t.toJSON(),null);await act(async()=>t.unmount());
 // Daily order details intentionally removed legacy setup controls; historical custody remains read-only.
 assert.match(await fs.readFile('apps/web/components/admin-order-details.tsx','utf8'),/order.legacy_lpg && !order.daily_run/);
 for(const [f,marker] of [['operations-completion','<LPGSetupAccess role={user.role}'],['fleet-workspace','<TripLPGOrders trip={trip} user={user}']]) assert((await fs.readFile('apps/web/components/'+f+'.tsx','utf8')).includes(marker));
});
test('LPGACCESS-TRIP: active trip links only matching branch/driver gas orders directly to canonical order details; stale reads and errors cannot expose another trip or submit writes',async()=>{
 const calls:any[]=[];let pending:any, t:any;
 (globalThis as any).lpgAccessApi=async(a:string,d?:any)=>{calls.push([a,d]);return {orders:[{id:'O1',reference:'EG-ONE',driver_id:'D1',branch_id:'lagos',status:'assigned'},{id:'O2',reference:'FOREIGN',driver_id:'D2',branch_id:'lagos',status:'assigned'},{id:'O3',reference:'OTHER BRANCH',driver_id:'D1',branch_id:'abuja',status:'assigned'},{id:'O4',reference:'FINISHED',driver_id:'D1',branch_id:'lagos',status:'delivered'}]};};
 await act(async()=>{t=create(React.createElement(TripLPGOrders,props));});
 assert.match(text(t),/EG-ONE/);assert.doesNotMatch(text(t),/FOREIGN|OTHER BRANCH|FINISHED/);assert.equal(t.root.findByType('a').props.href,'/admin/orders?orderId=O1');assert.match(text(t),/view only/);
 (globalThis as any).lpgAccessApi=()=>new Promise(resolve=>{pending=resolve;});
 await act(async()=>t.update(React.createElement(TripLPGOrders,{...props,trip:{...props.trip,id:'T2',driver_id:'D2'}})));
 assert.doesNotMatch(text(t),/EG-ONE/);
 await act(async()=>t.update(React.createElement(TripLPGOrders,{...props,trip:{...props.trip,id:'T3',driver_id:'D3'}})));
 // Resolve a previous trip request after switching context.
 const late=pending; await act(async()=>t.update(React.createElement(TripLPGOrders,{...props,trip:{...props.trip,id:'T4',driver_id:'D4'}})));
 await act(async()=>late({orders:[{id:'OLD',reference:'OLD TRIP',driver_id:'D3',branch_id:'lagos',status:'assigned'}]}));assert.doesNotMatch(text(t),/OLD TRIP/);
 (globalThis as any).lpgAccessApi=async()=>{throw Error('Read failed');};await act(async()=>t.update(React.createElement(TripLPGOrders,props)));assert.match(text(t),/Read failed/);
 (globalThis as any).lpgAccessApi=async()=>({orders:[]});await act(async()=>t.root.findByType('button').props.onClick());assert.match(text(t),/No gas orders/);
 for(const c of calls){assert.equal(c[0],'bulk.summary');assert.equal(c[1],undefined);}assert.equal(t.root.findAllByType('form').length,0);await act(async()=>t.unmount());
 let denied=0;(globalThis as any).lpgAccessApi=async()=>{denied++;};for(const extra of [{trip:{...props.trip,ended_at:'2026-11-25'}},{user:{...props.user,role:'driver'}}]){await act(async()=>{t=create(React.createElement(TripLPGOrders,{...props,...extra}));});assert.equal(t.toJSON(),null);await act(async()=>t.unmount());}assert.equal(denied,0);
});
test('LPGACCESS-SOURCE: exact reviewed permission-guidance scope preserves historical source and rejects unknown baselines',async()=>{
 const r=JSON.parse(await fs.readFile('docs/dispatch-lpg-access/reviewed-source.json','utf8'));
 for(const [f,e] of Object.entries(r.files) as any){assert.equal(createHash('sha256').update(await fs.readFile(f)).digest('hex'),await reviewedCurrentSourceHash(f, await reviewedDispatchLPGAccessHash(f,e.baselineSha256)));await assert.rejects(()=>reviewedDispatchLPGAccessHash(f,'0'.repeat(64)),/historical baseline/);}
 for(const [f,h] of Object.entries(r.additions))assert.equal(createHash('sha256').update(await fs.readFile(f)).digest('hex'),await reviewedCurrentSourceHash(f, h));
});
