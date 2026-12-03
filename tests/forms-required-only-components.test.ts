import test,{after} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import os from 'node:os';
import {createRequire} from 'node:module';
import {build} from 'esbuild';
import {setup} from './helpers/daily-delivery-fixture';
import {one} from '../apps/web/lib/db';
const req=createRequire(path.resolve('tests/native-renderer/package.json'));
const React=req('react'),{create,act}=req('react-test-renderer');
(globalThis as any).IS_REACT_ACT_ENVIRONMENT=true;
const dir=await fs.mkdtemp(path.join(os.tmpdir(),'easygas-simple-forms-'));
after(()=>fs.rm(dir,{recursive:true,force:true}));
await fs.writeFile(path.join(dir,'web.tsx'),`import React from 'react';export const api=(...a)=>globalThis.simpleFormsAPI(...a),money=String;export const Logo=()=>null,ProductArt=()=>null,Empty=()=>null,Loading=()=>null,useModalClose=()=>null;export const Notice=p=><p role="alert">{p.message}</p>;export const Modal=p=><section role="dialog" aria-label={p.title}>{p.children}</section>;`);
const native=path.join(dir,'native.tsx');
await fs.writeFile(native,(await fs.readFile('tests/helpers/native-host-shim.tsx','utf8'))+`\nexport const Feedback=Text,ContextSheet=View,NextList=View,NextIcon=View,NextRow=View;export const FocusedFormContext=React.createContext(true),ScreenTitleContext=React.createContext(null),usePrivateReadCache=()=>null;`);
const reactResolve=(b:any)=>b.onResolve({filter:/^react(\/.*)?$/},(a:any)=>({path:req.resolve(a.path),external:true}));
await build({stdin:{contents:`export{OperationForm}from'./apps/web/components/operations-completion';export{ActionForm}from'./apps/web/components/workflows';export{ServiceForm}from'./apps/web/components/professional-services';export{FleetWorkspace}from'./apps/web/components/fleet-workspace';`,resolveDir:process.cwd(),loader:'tsx'},outfile:path.join(dir,'web.cjs'),bundle:true,format:'cjs',platform:'node',jsx:'automatic',loader:{'.css':'empty'},plugins:[{name:'host',setup(b){reactResolve(b);b.onResolve({filter:/^\.\/ui$/},()=>({path:path.join(dir,'web.tsx')}));}}]});
await build({entryPoints:['apps/mobile/Workflows.tsx'],outfile:path.join(dir,'native.cjs'),bundle:true,format:'cjs',platform:'node',jsx:'automatic',plugins:[{name:'host',setup(b){reactResolve(b);b.onResolve({filter:/^(react-native|expo-.*|\.\/(CustomerUI|theme|typography|surfaces|ContextSheet|EasyGasLoader|MobileNextUI))$/},()=>({path:native}));}}]});
const{OperationForm,ActionForm,ServiceForm,FleetWorkspace}=req(path.join(dir,'web.cjs'));
const{NativeForm}=req(path.join(dir,'native.cjs'));
const input=(t:any,name:string)=>t.root.findAllByType('input').find((n:any)=>n.props.name===name);
async function send(t:any,overrides:Record<string,any>={}){
 const previous=globalThis.FormData;
 const values=Object.fromEntries(t.root.findAll((n:any)=>['input','textarea','select'].includes(n.type)&&n.props.name).map((n:any)=>[n.props.name,n.props.type==='checkbox'?(n.props.defaultChecked?'on':''):n.props.defaultValue??'']));
 (globalThis as any).FormData=class{get(k:string){return ({...values,...overrides})[k]??null}has(k:string){return Boolean(this.get(k))}};
 try{await act(async()=>t.root.findByType('form').props.onSubmit({preventDefault(){},currentTarget:{}}));}finally{globalThis.FormData=previous;}
}
test('FORM03-RENDER: actual shared web forms omit extras, retain required consent and preserve canonical optional values on submission',async()=>{
 for(const C of[OperationForm,ActionForm,ServiceForm]){let t:any;const calls:any[]=[];(globalThis as any).simpleFormsAPI=async(a:string,d:any)=>{calls.push(d);return{ok:true}};
  try{await act(async()=>{t=create(React.createElement(C,{action:'fleet.vehicle.update',title:'Save',fields:[{name:'label',label:'Vehicle',value:'Old'},{name:'estimatedLitresPer100km',label:'Fuel estimate',type:'number',optional:true,required:false,value:7},{name:'lpgSuitable',label:'LPG safety decision',type:'checkbox',value:false}],send:async(d:any)=>{calls.push(d);return{ok:true}}}));});
   assert(input(t,'label'));assert(!input(t,'estimatedLitresPer100km'));assert(input(t,'lpgSuitable'));
   await send(t,{label:'New',estimatedLitresPer100km:'99'});assert.equal(calls.length,1);assert.equal(calls[0].estimatedLitresPer100km,7);assert.equal(calls[0].lpgSuitable,false);
  }finally{if(t)await act(async()=>t.unmount());}
 }
});
test('FORM03-VEHICLE: real fleet edit and handler change a name without clearing hidden payload/fuel values or bypassing capacity verification',async()=>{
 const f=await setup();let t:any;const reads:Promise<any>[]=[];
 try{await f.db.query('UPDATE driver_vehicles SET physical_capacity_grams=250000,estimated_litres_per_100km=7 WHERE id=$1',[f.v.id]);await f.db.query('UPDATE sessions SET verified_at=NULL WHERE user_id=$1',[f.actors.owner.id]);
  (globalThis as any).simpleFormsAPI=(a:string,d:any)=>{const p=f.call('owner',a,d);if(a==='fleet.summary')reads.push(p);return p;};
  await act(async()=>{t=create(React.createElement(FleetWorkspace,{user:{id:f.actors.owner.id,role:'owner',branchId:'lagos'},initialTab:'vehicles',Form:OperationForm,TripActions:()=>null}));});
  await act(async()=>{await Promise.all(reads)});const edit=t.root.findAllByProps({role:'menuitem'}).find((n:any)=>n.children.includes('Edit vehicle'));assert(edit);await act(async()=>edit.props.onClick());assert(input(t,'productTransport'));assert(input(t,'physicalCapacityKg'));assert.equal(input(t,'physicalCapacityKg').props.required,true);assert(!input(t,'estimatedLitresPer100km'));await send(t,{label:'Simplified actual edit'});await act(async()=>{await Promise.all(reads)});
  let row=await one(f.db,'SELECT label,capacity_grams,physical_capacity_grams,estimated_litres_per_100km FROM driver_vehicles WHERE id=$1',[f.v.id]);assert.equal(row!.label,'Simplified actual edit');assert.equal(Number(row!.capacity_grams),200000);assert.equal(Number(row!.physical_capacity_grams),250000);assert.equal(Number(row!.estimated_litres_per_100km),7);
  assert.equal((await one(f.db,'SELECT verified_at FROM sessions WHERE user_id=$1',[f.actors.owner.id]))!.verified_at,null);
  const editAgain=t.root.findAllByProps({role:'menuitem'}).find((n:any)=>n.children.includes('Edit vehicle'));await act(async()=>editAgain.props.onClick());await send(t,{capacityKg:'201'});assert(input(t,'verificationPassword'));assert.equal(Number((await one(f.db,'SELECT capacity_grams FROM driver_vehicles WHERE id=$1',[f.v.id]))!.capacity_grams),200000);
 }finally{if(t)await act(async()=>t.unmount());await f.db.close?.();}
});
test('FORM03-NATIVE: native form removes extras, never invents zero acquisition cost, retains false decisions and blocks missing safety confirmation',async()=>{
 let t:any;const calls:any[]=[];
 try{await act(async()=>{t=create(React.createElement(NativeForm,{api:async(a:string,d:any)=>{calls.push(d);return{ok:true}},action:'inventory.receipt',title:'Receipt',fields:[{name:'quantity',label:'Actual quantity',type:'number',value:1},{name:'unitCostKobo',label:'Actual acquisition cost',type:'number',required:false},{name:'supplierId',label:'Supplier',required:false},{name:'gas',label:'Bulk gas',type:'checkbox',required:false,value:false},{name:'receivingPassed',label:'Receiving inspection passed',type:'checkbox',required:true,value:false}]}));});
  assert(!t.root.findAllByType('TextInput').some((n:any)=>n.props.accessibilityLabel?.includes('Supplier')));
  const submit=()=>t.root.findAllByType('Pressable').find((n:any)=>n.findAllByType('Text').some((s:any)=>s.props.children==='Continue'));
  await act(async()=>submit().props.onPress());assert.equal(calls.length,0);assert.match(JSON.stringify(t.toJSON()),/Confirm Receiving inspection passed/);
  await act(async()=>t.root.findAllByType('Switch')[1].props.onValueChange(true));await act(async()=>submit().props.onPress());assert.equal(calls.length,1);assert.equal(calls[0].quantity,1);assert.equal(calls[0].gas,false);assert.equal(calls[0].receivingPassed,true);assert(!('unitCostKobo'in calls[0]));assert(!('supplierId'in calls[0]));
 }finally{if(t)await act(async()=>t.unmount());}
});
