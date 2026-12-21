import test, { after } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { createRequire } from 'node:module';
import { build } from 'esbuild';
import { phonePaymentFixture } from './helpers/phone-order-payment-fixture';
import { id } from '../apps/web/lib/auth';
import { one } from '../apps/web/lib/db';
const req=createRequire(path.resolve('tests/native-renderer/package.json'));
const React=req('react'), {create,act}=req('react-test-renderer');
(globalThis as any).IS_REACT_ACT_ENVIRONMENT=true;
const dir=await fs.mkdtemp(path.join(os.tmpdir(),'easygas-address-modal-'));
after(()=>fs.rm(dir,{recursive:true,force:true}));
const host=path.join(dir,'host.tsx'), empty=path.join(dir,'empty.mjs');
await fs.writeFile(host,`import React from 'react';
export const api=(...args)=>globalThis.addressModalApi(...args);
export const money=n=>'NGN '+n/100;
export const Notice=({message})=><p role="status">{message}</p>;
export const Modal=({title,onClose,children})=><section role="dialog"><h2>{title}</h2><button onClick={onClose}>Close</button>{children}</section>;
export const Loading=()=> <p>Loading</p>;
export const Empty=()=>null;export const Logo=()=>null;export const ProductArt=()=>null;
export const useSearchParams=()=>new URLSearchParams();export const useRouter=()=>({});
export const WorkspaceTabs=({tabs,onChange})=><nav>{tabs.map(([id,label])=><button key={id} onClick={()=>onChange(id)}>{label}</button>)}</nav>;
export const RecordPages=({children,rows})=>children(rows);
`);
const named=new Set<string>();
for(const f of ['apps/web/components/admin.tsx','apps/web/components/admin-order-details.tsx','apps/web/components/assisted-order.tsx','apps/web/components/phone-order-payment-actions.tsx']){
 const source=await fs.readFile(f,'utf8');
 for(const m of source.matchAll(/import[^;{}]*{([^}]+)}/g))for(const name of m[1].split(',')){const n=name.trim().replace(/^type\s+/,'').split(/\s+as\s+/)[0];if(n)named.add(n);}
}
await fs.writeFile(empty,`const empty=()=>null;export default empty;export {${[...named].map(n=>'empty as '+n).join(',')}};`);
await build({entryPoints:['apps/web/components/admin.tsx'],outfile:path.join(dir,'records.cjs'),bundle:true,platform:'node',format:'cjs',jsx:'automatic',plugins:[{name:'isolated-render-host',setup(b){
 b.onResolve({filter:/^react(\/.*)?$/},a=>({path:req.resolve(a.path),external:true}));
 b.onResolve({filter:/^next\/navigation$/},()=>({path:host}));
 b.onResolve({filter:/^lucide-react$/},()=>({path:empty}));
 b.onResolve({filter:/^\.\//},a=>{
  if(!a.resolveDir.endsWith('/apps/web/components'))return;
  if(['./record-table','./admin-order-details','./confirm-delivery-address','./use-records-data','./retained-read-state','./retained-read-store','./driver-assignment','./assisted-order','./phone-order-payment-actions'].includes(a.path))return;
  return {path:['./ui','./compact-workspace'].includes(a.path)?host:empty};
 });
 b.onLoad({filter:/\/apps\/web\/components\/admin\.tsx$/},async a=>({contents:(await fs.readFile(a.path,'utf8'))+'\nexport {Records};',loader:'tsx'}));
}}]});
const {Records}=req(path.join(dir,'records.cjs'));
const order={id:'11111111-1111-4111-8111-111111111111',reference:'EG-ADDRESS-KEEP',branch_id:'branch',location_id:'location',status:'preparing',tracking_version:3,payment_status:'verified',payment_method:'card',total_kobo:1580000,address:{street:'Synthetic Street',zone:'Lekki'},gas_lines:[{id:'line',grams:6000}],items:[],operational_review:'Confirm the address coverage'};
const button=(tree:any,label:string)=>(tree.root.findAllByProps({role:'dialog'})[0]??tree.root).findAllByType('button').find((b:any)=>b.children.join('')===label);
const text=(tree:any)=>JSON.stringify(tree.toJSON());
async function open(api:any, action='coverage'){
 (globalThis as any).addressModalApi=api;
 let tree:any;
 function Workspace(){const [refresh,setRefresh]=React.useState(0);return React.createElement(Records,{section:'orders',refresh,user:{id:'owner',role:'owner'},onChange:()=>setRefresh((n:number)=>n+1)});}
 await act(async()=>{tree=create(React.createElement(Workspace));});
 await act(async()=>tree.root.findAllByType('button').find((b:any)=>b.children[0]==='Details ').props.onClick());
 await act(async()=>tree.root.findByProps({'aria-label':'More order actions'}).props.onChange({target:{value:action}}));
 return tree;
}
function fixture(post:()=>any=async()=>({ok:true}),get?:()=>any){return async(action:string,body?:any)=>{
 if(action==='orders')return [order];if(action==='staff')return [];
 if(action.startsWith('gas.catalogue'))return {locations:[{id:'location',coverage:'Synthetic approved coverage',version:2}]};
 if(action==='delivery.coverage.confirm')return post();
 if(action.startsWith('orders?id='))return get?get():[{...order,operational_review:null}];
 throw Error('Unexpected API '+action);
};}
test('AORD-ADDRESS-STAY: real Orders parent and confirmation keep one modal, show success, refresh authoritative order and retain Back/Close',async()=>{
 const tree=await open(fixture());
 try{
  await act(async()=>tree.root.findByType('input').props.onChange({target:{checked:true}}));
  await act(async()=>button(tree,'Confirm address').props.onClick());
  assert.equal(tree.root.findAllByProps({role:'dialog'}).length,1);
  assert.match(text(tree),/Address confirmed\. You can now continue/);
  assert.doesNotMatch(text(tree),/Confirm the address coverage/);
  assert.equal(button(tree,'Address confirmed').props.disabled,true);
  await act(async()=>button(tree,'← Back to order').props.onClick());
  assert.equal(tree.root.findAllByProps({role:'dialog'}).length,1);
  assert.match(text(tree),/Assign driver/);
  await act(async()=>button(tree,'Close').props.onClick());
  assert.equal(tree.root.findAllByProps({role:'dialog'}).length,0);
 }finally{await act(async()=>tree.unmount());}
});
test('AORD-ADDRESS-RETRY: failed confirmation preserves checked input and modal; double submission is blocked and retry succeeds',async()=>{
 let calls=0,reject:any;
 const tree=await open(fixture(()=>{calls++;return calls===1?new Promise((_,r)=>reject=r):Promise.resolve({ok:true});}));
 try{
  await act(async()=>tree.root.findByType('input').props.onChange({target:{checked:true}}));
  await act(async()=>{const confirm=button(tree,'Confirm address').props.onClick;confirm();confirm();});
  assert.equal(calls,1);
  await act(async()=>reject(Error('Coverage changed; review it again')));
  assert.equal(tree.root.findAllByProps({role:'dialog'}).length,1);
  assert.equal(tree.root.findByType('input').props.checked,true);
  assert.match(text(tree),/Coverage changed/);
  await act(async()=>button(tree,'Confirm address').props.onClick());
  assert.equal(calls,2);assert.match(text(tree),/Address confirmed/);
 }finally{await act(async()=>tree.unmount());}
});
test('AORD-ADDRESS-LATE: a delayed order refresh cannot reopen the explicitly closed modal',async()=>{
 let resolve:any;const tree=await open(fixture(undefined,()=>new Promise(r=>resolve=r)));
 try{
  await act(async()=>tree.root.findByType('input').props.onChange({target:{checked:true}}));
  await act(async()=>button(tree,'Confirm address').props.onClick());
  assert.match(text(tree),/Address confirmed/);
  await act(async()=>button(tree,'Close').props.onClick());
  await act(async()=>resolve([{...order,operational_review:null}]));
  assert.equal(tree.root.findAllByProps({role:'dialog'}).length,0);
 }finally{await act(async()=>tree.unmount());}
});

const assigned={...order,status:'assigned',tracking_version:4,driver_id:'driver-ready',driver:{id:'driver-ready',name:'Synthetic driver'},legacy_lpg:true,operational_review:null};
function assignmentApi(post:(body:any)=>Promise<any>,get?:()=>any){let current=order;return async(action:string,body?:any)=>{
 if(action==='orders')return [current];if(action==='staff')return [];
 if(action.startsWith('dispatch.candidates?'))return {orderId:order.id,reference:order.reference,version:3,branch:{id:'branch',name:'Lagos'},checkedAt:new Date().toISOString(),writesEnabled:true,candidates:[{id:'driver-ready',name:'Synthetic driver',readiness:{ready:true,driverReady:true,reasons:[]}}]};
 if(action==='order.transition'){const result=await post(body);current=assigned;return result;}
 if(action.startsWith('orders?id='))return get?get():[current];
 throw Error('Unexpected API '+action);
};}
async function submitStatus(tree:any, values:any={driverId:'driver-ready',note:'Assign the selected branch driver'}){
 const Original=globalThis.FormData;
 (globalThis as any).FormData=class {constructor(private values:any){}get(name:string){return this.values[name];}[Symbol.iterator](){return Object.entries(this.values)[Symbol.iterator]();}};
 try{await act(async()=>(tree.root.findAllByProps({role:'dialog'})[0]??tree.root).findByType('form').props.onSubmit({preventDefault(){},currentTarget:values}));}
 finally{globalThis.FormData=Original;}
}
const submitAssignment=(tree:any)=>submitStatus(tree);
const chooseDriver=async(tree:any)=>act(async()=>tree.root.findByProps({type:'radio',value:'driver-ready'}).props.onChange());
test('AORD-ASSIGN-STAY: actual Orders and driver assignment keep one dialog, refresh driver/status, show next delivery action and preserve Close',async()=>{
 const writes:any[]=[];const tree=await open(assignmentApi(async body=>{writes.push(body);return {ok:true};}),'transition');
 try{
  assert.equal(button(tree,'Assign driver').props.disabled,true);
  await chooseDriver(tree);
  assert.equal(button(tree,'Assign driver').props.disabled,false);
  await submitAssignment(tree);
  assert.equal(writes.length,1);assert.equal(writes[0].status,'assigned');assert.equal(writes[0].driverId,'driver-ready');assert.equal(writes[0].version,3);
  assert.equal(tree.root.findAllByProps({role:'dialog'}).length,1);
  assert.match(text(tree),/Driver assigned\. You can continue/);
  assert.match(text(tree),/Synthetic driver/);
  assert.ok(tree.root.findAllByType('span').some((n:any)=>n.props.className==='status assigned'));
  assert.ok(button(tree,'Start delivery'));
  assert.equal(tree.root.findAllByType('form').length,0,'The completed assignment form is replaced with the refreshed overview');
  await act(async()=>button(tree,'Start delivery').props.onClick());
  assert.equal(tree.root.findByType('select').props.value,'out_for_delivery');
  assert.equal(tree.root.findAllByProps({type:'radio'}).length,0,'Continue uses the new assigned status, not the old assignment form');
  await act(async()=>button(tree,'Close').props.onClick());
  assert.equal(tree.root.findAllByProps({role:'dialog'}).length,0);
 }finally{await act(async()=>tree.unmount());}
});
test('AORD-ASSIGN-RETRY: denied assignment keeps the same form/modal, shows no success and permits a fresh eligible selection',async()=>{
 let calls=0;const tree=await open(assignmentApi(async()=>{calls++;if(calls===1)throw Error('Driver readiness changed. Review and retry.');return {ok:true};}),'transition');
 try{
  await submitAssignment(tree);assert.equal(calls,0,'No assignment before a ready driver is selected');
  await chooseDriver(tree);await submitAssignment(tree);
  assert.equal(tree.root.findAllByProps({role:'dialog'}).length,1);
  assert.match(text(tree),/Driver readiness changed/);
  assert.doesNotMatch(text(tree),/Driver assigned\. You can continue/);
  assert.equal(button(tree,'Assign driver').props.disabled,true);
  await chooseDriver(tree);await submitAssignment(tree);
  assert.equal(calls,2);assert.ok(button(tree,'Start delivery'));
 }finally{await act(async()=>tree.unmount());}
});

function statusApi(initial='placed',deny?:(action:string,body:any)=>void){
 let current={...assigned,status:initial,tracking_version:3};const writes:any[]=[];
 const api=async(action:string,body?:any)=>{
  if(action==='orders')return [current];if(action==='staff')return [];
  if(action.startsWith('dispatch.candidates?'))return {orderId:order.id,reference:order.reference,version:current.tracking_version,branch:{id:'branch',name:'Lagos'},checkedAt:new Date().toISOString(),writesEnabled:true,candidates:[{id:'driver-ready',name:'Synthetic driver',readiness:{ready:true,driverReady:true,reasons:[]}}]};
  if(action==='order.transition'||action==='delivery.complete'){
   deny?.(action,body);assert.equal(body.version,current.tracking_version,'Every new form submits the refreshed canonical version');
   writes.push({action,...body});current={...current,status:action==='delivery.complete'?'delivered':body.status,tracking_version:current.tracking_version+1};return {ok:true};
  }
  if(action.startsWith('orders?id='))return [current];
  throw Error('Unexpected API '+action);
 };return {api,writes};
}
test('AORD-STATUS-JOURNEY: one real Orders dialog spans acceptance, preparation, assignment, departure and delivered completion with fresh versions and next forms',async()=>{
 const {api,writes}=statusApi();const tree=await open(api,'transition');
 try{
  for(const [status,next] of [['accepted','Prepare order'],['preparing','Assign driver'],['assigned','Start delivery'],['out_for_delivery','Confirm delivery'],['delivered','']] as const){
   if(status==='assigned')await chooseDriver(tree);
   await submitStatus(tree,status==='delivered'?{handover:'on',code:'234567',amount:'0'}:{driverId:'driver-ready',note:'Synthetic recorded workflow step'});
   assert.equal(tree.root.findAllByProps({role:'dialog'}).length,1,status+' retains the same order dialog');
   assert.ok(tree.root.findAllByType('span').some((n:any)=>n.props.className==='status '+status));
   assert.equal(tree.root.findAllByType('form').length,0,'Completed action form is removed');
   if(next){assert.ok(button(tree,next),next+' offered for new status');await act(async()=>button(tree,next).props.onClick());}
  }
  assert.match(text(tree),/Delivery completed/);
  assert.equal(writes.length,5);assert.equal(writes.at(-1).action,'delivery.complete');assert.equal(writes.at(-1).handover,true);assert.equal(Object.hasOwn(writes.at(-1),'code'),false,'Doorstep refill uses photo/meter evidence rather than a customer code');assert.equal(writes.at(-1).collectedKobo,0);
  assert.equal(tree.root.findAllByType('select').length,0,'Delivered order has no further status actions');
  await act(async()=>button(tree,'Close').props.onClick());assert.equal(tree.root.findAllByProps({role:'dialog'}).length,0);
 }finally{await act(async()=>tree.unmount());}
});
test('AORD-STATUS-EXCEPTIONS: cancellation and delivery failure stay open with refreshed terminal or recovery actions',async()=>{
 for(const [initial,status] of [['accepted','cancelled'],['assigned','delivery_failed']]){
  const {api,writes}=statusApi(initial);const tree=await open(api,'transition');
  try{
   await act(async()=>tree.root.findAllByType('select').find((n:any)=>!n.props.name).props.onChange({target:{value:status}}));
   await submitStatus(tree,{note:'Synthetic authorised exception',failureReason:'customer_unavailable'});
   assert.equal(tree.root.findAllByProps({role:'dialog'}).length,1);
   assert.ok(tree.root.findAllByType('span').some((n:any)=>n.props.className==='status '+status));
   assert.equal(writes[0].status,status);
   if(status==='cancelled'){assert.match(text(tree),/Order cancelled/);assert.equal(tree.root.findAllByType('select').length,0);}
   else {assert.ok(button(tree,'Assign driver'));assert.equal(writes[0].failureReason,'customer_unavailable');}
  }finally{await act(async()=>tree.unmount());}
 }
});
test('AORD-STATUS-DENIED: departure and completion guards preserve the open form without false success; valid retries refresh in place',async()=>{
 let denyDeparture=true,denyCompletion=true;
 const {api,writes}=statusApi('assigned',(action)=>{
  if(action==='order.transition'&&denyDeparture){denyDeparture=false;throw Error('Complete pickup checks before departure');}
  if(action==='delivery.complete'&&denyCompletion){denyCompletion=false;throw Error('Current-visit refill photo is missing');}
 });
 const tree=await open(api,'transition');
 try{
  await submitStatus(tree);assert.match(text(tree),/Complete pickup checks/);assert.doesNotMatch(text(tree),/Delivery started/);assert.equal(writes.length,0);
  assert.equal(tree.root.findAllByProps({role:'dialog'}).length,1);assert.equal(tree.root.findAllByType('form').length,1);
  await submitStatus(tree);assert.ok(button(tree,'Confirm delivery'));assert.equal(writes.length,1);
  await act(async()=>button(tree,'Confirm delivery').props.onClick());
  await submitStatus(tree,{handover:'on',code:'wrong'});assert.match(text(tree),/refill photo is missing/);assert.doesNotMatch(text(tree),/Delivery completed/);assert.equal(writes.length,1);
  assert.equal(tree.root.findAllByProps({role:'dialog'}).length,1);assert.equal(tree.root.findAllByType('form').length,1);
  await submitStatus(tree,{handover:'on',code:'234567'});assert.match(text(tree),/Delivery completed/);assert.equal(writes.length,2);
 }finally{await act(async()=>tree.unmount());}
});

test('AORD-CANONICAL-JOURNEY: real phone-order creation, payment handlers, retained in-flight legacy Dispatch and measured/photo refill complete through one retained order dialog',async()=>{
 const env={...process.env};let f:any,tree:any,created:any;let handoffFailure=true;const steps:any[]=[];
 try{
  f=await phonePaymentFixture();await f.db.query("UPDATE users SET name='Synthetic modal customer',contact_phone='+2348012345678' WHERE id=$1",[f.actors.customer.id]);
  const trip=await f.start();
  (globalThis as any).addressModalApi=async(action:string,body?:any)=>{
   const [name,qs]=action.split('?');const input=body??Object.fromEntries(new URLSearchParams(qs));
   if(name==='orders'&&input.id&&handoffFailure){handoffFailure=false;throw Error('Synthetic order read interrupted; retry in this dialog');}
   const result=await f.call('owner',name,input);
   if(name==='order.assisted.create')created=result;
   if(['order.assisted.create','order.transition','delivery.complete','delivery.coverage.confirm'].includes(name))steps.push({action:name,status:input.status??null});
   return result;
  };
  function Workspace(){const [refresh,setRefresh]=React.useState(0);return React.createElement(Records,{section:'orders',refresh,user:{id:f.actors.owner.id,role:'owner'},onChange:()=>setRefresh((n:number)=>n+1)});}
  await act(async()=>{tree=create(React.createElement(Workspace));});
  await act(async()=>button(tree,'New phone order').props.onClick());
  assert.equal(tree.root.findAllByProps({role:'dialog'}).length,1);
  await act(async()=>tree.root.findAllByType('input').find((n:any)=>n.props.value===''&&n.props.onChange).props.onChange({target:{value:'08012345678'}}));
  await act(async()=>tree.root.findAllByType('form')[0].props.onSubmit({preventDefault(){}}));
  await act(async()=>tree.root.findAllByType('button').find((n:any)=>n.props.className==='phone-customer-result').props.onClick());
  await act(async()=>tree.root.findAllByType('select').find((n:any)=>n.props.name==='location').props.onChange({target:{value:'lekki'}}));
  const values={name:'Synthetic modal customer',phone:'08012345678',street:'12 Synthetic Modal Street',capacity:'6',kg:'6',product:'',quantity:'1',date:new Date(Date.now()+86400000).toISOString().slice(0,10),window:'14:00–18:00',instructions:''};
  await submitStatus(tree,values);assert.match(text(tree),/Confirm quoted order/);
  await submitStatus(tree,values);assert.ok(created?.paymentLink);assert.match(text(tree),/Payment link ready/);assert.equal(tree.root.findAllByProps({role:'dialog'}).length,1);
  await act(async()=>button(tree,'Continue with order').props.onClick());
  assert.match(text(tree),/Payment link ready/);assert.match(text(tree),/order read interrupted/);assert.equal(tree.root.findAllByProps({role:'dialog'}).length,1);
  await act(async()=>button(tree,'Continue with order').props.onClick());
  assert.equal(tree.root.findAllByProps({role:'dialog'}).length,1);assert.ok(button(tree,'Send payment link'));
  assert.doesNotMatch(text(tree),/dispatch is held until verified payment/,'The completed creation panel is cleared after handing off to the order');
  const [linkId,token]=new URL(created.paymentLink.url).hash.slice(1).split(':');const p={o:created,linkId,token};
  assert.equal((await f.http('view',{linkId,token})).status,200);assert.equal((await f.confirm(p)).status,200);assert.equal((await f.pay(p)).v.body.status,'paid');
  await act(async()=>button(tree,'Refresh order').props.onClick());
  assert.ok(button(tree,'Prepare order'));assert.ok(!button(tree,'Send payment link'));assert.equal(tree.root.findAllByProps({role:'dialog'}).length,1);
  await act(async()=>tree.root.findByProps({'aria-label':'More order actions'}).props.onChange({target:{value:'coverage'}}));
  await act(async()=>tree.root.findByProps({role:'dialog'}).findAllByType('input').find((n:any)=>n.props.type==='checkbox'&&n.props.onChange).props.onChange({target:{checked:true}}));
  await act(async()=>button(tree,'Confirm address').props.onClick());assert.match(text(tree),/Address confirmed/);assert.equal(tree.root.findAllByProps({role:'dialog'}).length,1);
  await act(async()=>button(tree,'← Back to order').props.onClick());await act(async()=>button(tree,'Prepare order').props.onClick());await submitStatus(tree,{note:'Synthetic actual preparation for paid refill'});
  assert.ok(button(tree,'Assign driver'));await act(async()=>button(tree,'Assign driver').props.onClick());
  await act(async()=>tree.root.findByProps({type:'radio',value:f.actors.driver.id}).props.onChange());
  await submitStatus(tree,{note:'Synthetic qualified driver assigned',driverId:f.actors.driver.id});assert.ok(button(tree,'Set up daily delivery'),'A new gas order offers simplified setup before any legacy record exists');assert.ok(!button(tree,'Start delivery'));assert.equal(tree.root.findAllByProps({role:'dialog'}).length,1);
  await f.ack(created);
  const load=await f.run('inventory','bulk.load.issue',{tripId:trip.id,meterId:f.meter.id,grams:10000,meterReadingGrams:100000,orderIds:[created.id],reason:'Synthetic measured vehicle load'});
  await f.run('driver','bulk.load.acknowledge',{loadId:load.id,version:1,returnGrams:10000,meterReadingGrams:100000,reason:'Synthetic independent mass acknowledgement'});
  await f.pickup(created);
  await act(async()=>button(tree,'Refresh order').props.onClick());await act(async()=>button(tree,'Start delivery').props.onClick());await submitStatus(tree,{note:'Synthetic pickup checked and delivery departed'});
  assert.ok(button(tree,'Confirm delivery'));assert.equal(tree.root.findAllByProps({role:'dialog'}).length,1);
  await f.run('driver','delivery.arrived',{orderId:created.id,version:(await f.snapshot(created.id)).tracking_version,reason:'Synthetic actual arrival'});
  await f.run('driver','bulk.dispense',{loadId:load.id,version:2,orderId:created.id,meterReadingGrams:106000,reason:'Synthetic measured full6000g supplied'});
  await act(async()=>button(tree,'Refresh order').props.onClick());await act(async()=>button(tree,'Confirm delivery').props.onClick());
  await submitStatus(tree,{handover:'on',amount:'0'});assert.match(text(tree),/photo before completing/i);assert.equal((await f.snapshot(created.id)).status,'out_for_delivery');
  await f.proof(created);await submitStatus(tree,{handover:'on',amount:'0'});
  assert.match(text(tree),/Delivery completed/);assert.equal(tree.root.findAllByProps({role:'dialog'}).length,1);assert.equal((await f.snapshot(created.id)).status,'delivered');
  assert.equal(Number((await one(f.db,'SELECT count(*) n FROM cylinder_inspections'))!.n),0);
  assert.equal(Number((await one(f.db,'SELECT count(*) n FROM verified_payments WHERE order_id=$1',[created.id]))!.n),1);
  await f.run('driver','bulk.return.declare',{loadId:load.id,version:3,returnGrams:4000,reason:'Synthetic actual tank remainder'});
  await f.run('inventory','bulk.return.receive',{loadId:load.id,version:4,returnGrams:4000,reason:'Synthetic independently received remainder'});await f.end();assert.equal(await f.trip(),undefined);
  console.log('Canonical journey: '+steps.map(s=>s.action+(s.status?':'+s.status:'')).join(' → '));
 }finally{if(tree)await act(async()=>tree.unmount());await f?.db.close?.();process.env=env;}
});
