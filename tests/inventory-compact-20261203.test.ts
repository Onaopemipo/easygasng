import test,{after} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import os from 'node:os';
import {createRequire} from 'node:module';
import {build} from 'esbuild';
import {setTimeout as delay} from 'node:timers/promises';
const req=createRequire(path.resolve('tests/native-renderer/package.json'));
const React=req('react'),{create,act}=req('react-test-renderer');
(globalThis as any).IS_REACT_ACT_ENVIRONMENT=true;
const dir=await fs.mkdtemp(path.join(os.tmpdir(),'easygas-inventory-compact-'));
after(()=>fs.rm(dir,{recursive:true,force:true}));
const host=path.join(dir,'host.tsx');
await fs.writeFile(host,`import React from 'react';
export const api=(a,d)=>globalThis.inventoryCompactApi(a,d),money=v=>'₦'+v/100;
export const Loading=p=><p role="status">{p.label}</p>,Notice=p=><p role={p.type==='error'?'alert':'status'}>{p.message}</p>,ProductArt=p=><span data-art={p.product.sku}/>;
export const Modal=p=><section role="dialog" aria-label={p.title}><button aria-label="Close dialog" onClick={p.onClose}>Close</button>{p.children}</section>;
export const ActionLoadingIndicator=p=><span role="status">{p.label}</span>;
export const BusinessCentre=p=><div data-workflow={p.inventoryTab} data-branch={p.inventoryBranch} data-dialog-mode={p.inventoryDialog}/>;
export const OperationForm=p=><form data-operation={p.action} data-version={p.fields?.find(f=>f.name==='version')?.value} data-manifest={p.fields?.find(f=>f.name==='manifestId')?.value} data-verify={p.requireVerification}/>;
export default p=><a {...p}/>;
export const useSearchParams=()=>{const[v,set]=React.useState(globalThis.inventoryUrl);React.useEffect(()=>{globalThis.inventoryListeners.add(set);return()=>globalThis.inventoryListeners.delete(set)},[]);return new URLSearchParams(v.split('?')[1]??'')};
export const useRouter=()=>globalThis.inventoryRouter;`);
await build({entryPoints:['apps/web/components/inventory-workspace.tsx'],outfile:path.join(dir,'component.cjs'),bundle:true,format:'cjs',platform:'node',jsx:'automatic',loader:{'.css':'empty'},plugins:[{name:'host',setup(b){b.onResolve({filter:/^react(\/.*)?$/},a=>({path:req.resolve(a.path),external:true}));b.onResolve({filter:/^(next\/(navigation|link)|\.\/(ui|easygas-loader|business-centre|operations-completion))$/},()=>({path:host}));}}]});
const Inventory=req(path.join(dir,'component.cjs')).default;
const words=(v:any):string=>v==null?'':typeof v==='string'||typeof v==='number'?String(v):Array.isArray(v)?v.map(words).join(' '):words(v.children);
const button=(t:any,text:string)=>t.root.findAllByType('button').find((n:any)=>words(n.props.children).trim()===text);
const stock=()=>({generatedAt:'2026-12-03T00:00:00Z',scope:'Lagos',permissions:{write:true,history:true,export:true,cylinders:true,products:true,services:true,approvals:true},summary:{physical:12,reserved:3,held:2,gas_available:25000,gas_held:200,alerts:1,out:0},categories:[{family:'gas',count:1},{family:'accessories',count:1}],total:21,rows:[{branch_id:'lagos',branch:'Lagos',product_id:'hose',name:'Synthetic hose',sku:'hose',asset:'hose',category:'Accessories',unit:'units',on_hand:12,reserved:3,available:7,held:2,threshold:10}],gas:[{branch_id:'lagos',branch:'Lagos',on_hand:25500,reserved:300,held:200,available:25000,threshold:null}],valuation:{totalKobo:null,reason:'Acquisition evidence incomplete.'},pending:2,branches:[{id:'lagos',name:'Lagos',active:true},{id:'other',name:'Other branch',active:true}]});
const manifests=()=>({trips:[{id:'trip',vehicle_id:'vehicle',label:'Synthetic van',branch_id:'lagos',physical_capacity_grams:50000}],products:[{id:'hose',name:'Synthetic hose',branch_id:'lagos',available:7,category:'Accessories'}],loads:[{id:'manifest-1',version:3,name:'Synthetic manifested hose',label:'Synthetic van',branch_id:'lagos',state:'returning',available:1,reserved:2,handed:3,returned:4,removed:0,serialized:false,serials:[],events:[{kind:'issued',created_at:'2026-12-03T00:00:00Z',detail:{reason:'Synthetic measured stock'}}]}]});
async function setup(url='/admin/inventory',overrides:any={}){
 (globalThis as any).window={addEventListener(){},removeEventListener(){}};
 (globalThis as any).document={hidden:false};
 (globalThis as any).inventoryUrl=url;(globalThis as any).inventoryListeners=new Set();
 (globalThis as any).inventoryRouter={replace(next:string){(globalThis as any).inventoryUrl=next;for(const f of(globalThis as any).inventoryListeners)f(next)},push(){}};
 const reads:string[]=[];let denied=0,fail=false;const data={...stock(),...overrides};
 const previous=globalThis.fetch;
 (globalThis as any).fetch=async(input:string)=>{reads.push(input);return new Response(JSON.stringify(denied?{error:'Scoped access denied.'}:fail?{error:'Synthetic read failed.'}:input.includes('inventory.movements')?{rows:[{id:'m1',name:'Synthetic hose',sku:'hose',branch_id:'lagos',quantity:2,unit:'units',kind:'receipt',reference:'QA reference',actor:'Synthetic staff',reason:'Required verified receipt',created_at:'2026-12-03T00:00:00Z'}],total:1}:data),{status:denied|| (fail?503:200)})};
 (globalThis as any).inventoryCompactApi=async()=>manifests();
 let t:any;await act(async()=>{t=create(React.createElement(Inventory,{user:{id:'owner',role:'owner',branchId:'lagos'}}))});await act(async()=>{await delay(290)});
 return {t,reads,data,deny:(status:number)=>denied=status,fail:()=>fail=true,async close(){await act(async()=>t.unmount());globalThis.fetch=previous}};
}
test('INV03-VIEWS: actual inventory defaults to one stock table and loads manifests only in their dedicated view',async()=>{
 const f=await setup();try{assert.equal(f.t.root.findAllByType('table').length,1);assert.equal(f.t.root.findAllByProps({className:'manifest-workspace'}).length,0);assert.equal(f.t.root.findAllByProps({className:'iw-rail'}).length,0);assert.equal(f.t.root.findAllByType('h1').length,1);
 await act(async()=>button(f.t,'Vehicle manifests').props.onClick());await act(async()=>{await delay(290)});assert.equal(f.t.root.findAllByType('table').length,1);assert.match(words(f.t.toJSON()),/Synthetic manifested hose/);assert.equal(f.t.root.findAllByProps({'aria-label':'Stock table, scroll for more records'}).length,0);assert.match((globalThis as any).inventoryUrl,/tab=manifests/);
 }finally{await f.close()}
});
test('INV03-DETAILS: current stock, gas, valuation and movement information opens in focused dialogs without inventing zero valuation',async()=>{
 const f=await setup();try{
 await act(async()=>button(f.t,'Synthetic hose').props.onClick());let dialog=f.t.root.findByProps({role:'dialog'});assert.equal(dialog.props['aria-label'],'Stock details');assert.match(words(dialog),/12 units/);assert.match(words(dialog),/7 units/);assert.match(words(dialog),/2 units/);await act(async()=>f.t.root.findByProps({'aria-label':'Close dialog'}).props.onClick());
 await act(async()=>f.t.root.findAllByType('button').find((n:any)=>words(n).includes('Available gas')).props.onClick());assert.equal(f.t.root.findByProps({role:'dialog'}).props['aria-label'],'Bulk gas balances');assert.match(words(f.t.root.findByProps({role:'dialog'})),/25\.5/);await act(async()=>f.t.root.findByProps({'aria-label':'Close dialog'}).props.onClick());
 await act(async()=>f.t.root.findAllByType('button').find((n:any)=>words(n).includes('Eligible stock value')).props.onClick());assert.match(words(f.t.root.findByProps({role:'dialog'})),/Unavailable/);assert.doesNotMatch(words(f.t.root.findByProps({role:'dialog'})),/₦0/);await act(async()=>f.t.root.findByProps({'aria-label':'Close dialog'}).props.onClick());
 await act(async()=>button(f.t,'Movements').props.onClick());await act(async()=>{await delay(290)});await act(async()=>f.t.root.findByProps({'aria-label':'View movement QA reference'}).props.onClick());assert.match(words(f.t.root.findByProps({role:'dialog'})),/Required verified receipt/);assert.match(words(f.t.root.findByProps({role:'dialog'})),/Synthetic staff/);
 }finally{await f.close()}
});
test('INV03-FILTERS: search, branch and paging preserve canonical URL filters and advanced sorting remains accessible',async()=>{
 const f=await setup('/admin/inventory?category=accessories&page=2');try{
 await act(async()=>f.t.root.findByProps({'aria-label':'Search inventory'}).props.onChange({target:{value:'hose%'}}));await act(async()=>{await delay(290)});assert.match(f.reads.at(-1)!,/q=hose%25/);assert.doesNotMatch((globalThis as any).inventoryUrl,/page=/);assert.match((globalThis as any).inventoryUrl,/category=accessories/);
 await act(async()=>button(f.t,'Filters').props.onClick());assert.equal(f.t.root.findByProps({role:'dialog'}).props['aria-label'],'Inventory filters');const select=f.t.root.findAllByType('select').find((n:any)=>n.props.value==='name');await act(async()=>select.props.onChange({target:{value:'available_desc'}}));await act(async()=>{await delay(290)});assert.match((globalThis as any).inventoryUrl,/sort=available_desc/);assert.equal(f.t.root.findByProps({role:'dialog'}).props['aria-label'],'Inventory filters');
 }finally{await f.close()}
});
test('INV03-OPERATIONS: existing deep links open governed workflows in modals with the chosen branch, preserving read-only roles',async()=>{
 const f=await setup('/admin/inventory?tab=receipts&branchId=other');try{const modal=f.t.root.findByProps({role:'dialog'});assert.equal(modal.props['aria-label'],'Add stock');const workflow=f.t.root.findAll((n:any)=>n.props['data-workflow']==='receipts')[0];assert.equal(workflow.props['data-branch'],'other');assert.equal(workflow.props['data-dialog-mode'],true);assert.equal(f.t.root.findAllByType('table').length,1);
 }finally{await f.close()}
 const ro=await setup('/admin/inventory?tab=receipts',{permissions:{write:false,history:true,export:false}});try{assert.match(words(ro.t.root.findByProps({role:'dialog'})),/not permitted/);assert(!button(ro.t,'Add stock'));assert.equal(ro.t.root.findAll(n=>n.props['data-workflow']).length,0)}finally{await ro.close()}
});
test('INV03-RECOVERY: failed reads label retained results and disable mutations; revoked access removes details and stock',async()=>{
 const f=await setup();try{await act(async()=>button(f.t,'Synthetic hose').props.onClick());f.fail();await act(async()=>f.t.root.findByProps({'aria-label':'Refresh inventory records'}).props.onClick());assert.match(words(f.t.toJSON()),/Showing saved results/);assert.equal(button(f.t,'Add stock').props.disabled,true);f.deny(403);await act(async()=>f.t.root.findByProps({'aria-label':'Refresh inventory records'}).props.onClick());assert.equal(f.t.root.findAllByType('table').length,0);assert.equal(f.t.root.findAllByProps({role:'dialog'}).length,0);assert.match(words(f.t.toJSON()),/Scoped access denied/)}finally{await f.close()}
});
test('INV03-IDENTITY: a new actor never sees an old scoped snapshot or its open details',async()=>{
 const f=await setup();try{await act(async()=>button(f.t,'Synthetic hose').props.onClick());(globalThis as any).fetch=()=>new Promise(()=>{});await act(async()=>f.t.update(React.createElement(Inventory,{user:{id:'foreign',role:'manager',branchId:'other'}})));assert.equal(f.t.root.findAllByType('table').length,0);assert.equal(f.t.root.findAllByProps({role:'dialog'}).length,0);assert.doesNotMatch(words(f.t.toJSON()),/Synthetic hose/)}finally{await f.close()}
});

test('INV03-MANIFEST-ACTION: compact row actions retain exact manifest/version and existing independent verification requirement',async()=>{
 const f=await setup();try{await act(async()=>button(f.t,'Vehicle manifests').props.onClick());await act(async()=>{await delay(290)});await act(async()=>button(f.t,'Receive return').props.onClick());const form=f.t.root.findByProps({'data-operation':'manifest.return.receive'});assert.equal(form.props['data-manifest'],'manifest-1');assert.equal(form.props['data-version'],3);assert.equal(form.props['data-verify'],true);assert.equal(f.t.root.findAllByType('form').length,1)}finally{await f.close()}
});
