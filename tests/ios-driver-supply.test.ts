import test,{after} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import {createRequire} from 'node:module';
import {build} from 'esbuild';
import {phonePaymentFixture} from './helpers/phone-order-payment-fixture';
import {id} from '../apps/web/lib/auth';
const req=createRequire(path.resolve('tests/native-renderer/package.json')),React=req('react'),{create,act}=req('react-test-renderer');
(globalThis as any).IS_REACT_ACT_ENVIRONMENT=true;
const dir=await fs.mkdtemp(path.join(os.tmpdir(),'easygas-ios-supply-'));after(()=>fs.rm(dir,{recursive:true,force:true}));
const host=path.join(dir,'host.tsx');
await fs.writeFile(host,(await fs.readFile('tests/helpers/native-host-shim.tsx','utf8'))+`\nexport const Feedback=Text,ContextSheet=View,NextList=View,NextIcon=View;export const NextRow=({title,onPress})=>React.createElement(Pressable,{onPress},React.createElement(Text,null,title));export const FocusedFormContext=React.createContext(false),ScreenTitleContext=React.createContext(null),usePrivateReadCache=()=>null;`);
await build({entryPoints:['apps/mobile/BulkLPG.tsx'],outfile:path.join(dir,'supply.cjs'),bundle:true,platform:'node',format:'cjs',jsx:'automatic',plugins:[{name:'native-host',setup(b){
 b.onResolve({filter:/^react(\/.*)?$/},a=>({path:req.resolve(a.path),external:true}));
 b.onResolve({filter:/^(react-native|expo-.*|\.\/(CustomerUI|theme|typography|surfaces|ContextSheet|EasyGasLoader|MobileNextUI))$/},()=>({path:host}));
}}]});
const Supply=req(path.join(dir,'supply.cjs')).default;
const press=async(t:any,label:string)=>{const b=t.root.findAllByType('Pressable').find((n:any)=>n.props.accessibilityLabel===label||n.findAllByType('Text').some((x:any)=>x.props.children===label));assert(b,label);await act(async()=>b.props.onPress());};
test('IOSDRV-SUPPLY-CANONICAL: actual native form records measured supply with stable retry identity and preserves uncertain outcomes',async()=>{
 const f=await phonePaymentFixture();let tree:any;try{
  const trip=await f.start(),p=await f.makePhone();await f.http('view',{linkId:p.linkId,token:p.token});await f.confirm(p);await f.pay(p);
  await f.call('owner','delivery.coverage.confirm',{orderId:p.o.id,reason:'Synthetic iOS native form reviewed address'});
  await f.run('dispatcher','dispatch.assign',{orderId:p.o.id,driverId:f.actors.driver.id,version:(await f.snapshot(p.o.id)).tracking_version,prepare:true,reason:'Synthetic native form driver assignment'});await f.ack(p.o);
  const load=await f.run('inventory','bulk.load.issue',{tripId:trip.id,meterId:f.meter.id,grams:10000,meterReadingGrams:100000,orderIds:[p.o.id],reason:'Synthetic measured load fixture'});
  await f.run('driver','bulk.load.acknowledge',{loadId:load.id,version:1,returnGrams:10000,meterReadingGrams:100000,reason:'Synthetic load acknowledgement'});
  let o=(await f.call('driver','orders',{id:p.o.id}))[0];await f.run('driver','driver.depart',{orderId:o.id,version:o.tracking_version,manifest:o.manifest,loadConfirmed:true});
  await f.run('driver','delivery.arrived',{orderId:o.id,version:(await f.snapshot(o.id)).tracking_version,reason:'Synthetic arrival for native form acceptance'});
  const requests:any[]=[];let loseResponse=true;
  const api=async(a:string,d?:any)=>{if(a==='bulk.summary')return f.call('driver',a);requests.push({...d});const result=await f.call('driver',a,d);if(loseResponse){loseResponse=false;throw new TypeError('Synthetic lost response after server commit')};return result;};
  await act(async()=>{tree=create(React.createElement(Supply,{api,orderId:o.id,order:o}));});
  await press(tree,'Record dispensing · '+o.reference);
  const input=tree.root.findAllByType('TextInput').find((n:any)=>String(n.props.accessibilityLabel).startsWith('New cumulative meter reading'));
  await act(async()=>input.props.onChangeText('106000'));
  await press(tree,'Continue');assert.equal(requests.length,0);assert.match(JSON.stringify(tree.toJSON()),/Confirm I physically dispensed/);
  await act(async()=>tree.root.findByType('Switch').props.onValueChange(true));
  await press(tree,'Continue');assert.equal(requests.length,1);assert.match(requests[0].operationKey,/^[a-f0-9-]{36}$/);assert.match(JSON.stringify(tree.toJSON()),/Synthetic lost response/);
  await press(tree,'Continue');assert.equal(requests.length,2);assert.equal(requests[1].operationKey,requests[0].operationKey);
  const summary=await f.call('driver','bulk.summary');assert.equal(Number(summary.loads[0].dispensed_grams),6000);assert.equal(Number(summary.loads[0].version),3);
  assert.equal(summary.loads[0].allocations[0].state,'dispensed');
  await assert.rejects(async()=>f.run('driver','driver.complete',{orderId:o.id,version:(await f.snapshot(o.id)).tracking_version,handover:true}),/proof photo/);
 }finally{if(tree)await act(async()=>tree.unmount());await f.db.close?.();}
});
