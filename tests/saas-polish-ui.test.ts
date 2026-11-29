import test, { after } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, writeFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { createRequire } from 'node:module';
import { build } from 'esbuild';
const req=createRequire(resolve('tests/native-renderer/package.json'));
const React=req('react'),{create,act}=req('react-test-renderer');
(globalThis as any).IS_REACT_ACT_ENVIRONMENT=true;
const temp=await mkdtemp(join(tmpdir(),'easygas-admin-loading-ui-'));
after(()=>rm(temp,{recursive:true,force:true}));
const browser=join(temp,'browser.tsx');
await writeFile(browser,`import React from 'react';export const createPortal=c=>c;export const usePathname=()=>'/admin';export default function Link({children,...p}){return <a {...p}>{children}</a>}`);
await build({stdin:{contents:"export {default} from './apps/web/components/admin-overview';",resolveDir:process.cwd(),loader:'tsx'},outfile:join(temp,'ui.cjs'),bundle:true,format:'cjs',platform:'node',jsx:'automatic',plugins:[{name:'browser',setup(b){b.onResolve({filter:/^react(\/.*)?$/},a=>({path:req.resolve(a.path),external:true}));b.onResolve({filter:/^(react-dom|next\/navigation|next\/link)$/},()=>({path:browser}));}}]});
const Dashboard=createRequire(import.meta.url)(join(temp,'ui.cjs')).default;
const text=(v:any):string=>v==null?'':typeof v==='string'?v:Array.isArray(v)?v.map(text).join(' '):text(v.children);
test('UX29-DASHBOARD-UI: one initial loading stage, stable refresh, scoped failure, privilege revocation and no financial card spinners',async()=>{
 const previous={window:(globalThis as any).window,document:(globalThis as any).document,fetch:globalThis.fetch,setInterval:globalThis.setInterval,clearInterval:globalThis.clearInterval};
 const noop=()=>{};let renderer:any,financeRelease:((value:any)=>void)|undefined,financeStage='deferred',primaryStage='success',calls=0;
 (globalThis as any).window={location:{pathname:'/admin'},addEventListener:noop,removeEventListener:noop,dispatchEvent:noop};
 (globalThis as any).document={hidden:false,addEventListener:noop,removeEventListener:noop};
 (globalThis as any).setInterval=(()=>1) as any;(globalThis as any).clearInterval=noop;
 globalThis.fetch=(async(url:any)=>{calls++;const action=String(url);const query=new URL(action,'http://local').searchParams;
 if(action.includes('business.snapshot')){if(financeStage==='failure')return{ok:false,status:503,json:async()=>({error:'Financial provider unavailable'})};if(financeStage==='forbidden')return{ok:false,status:403,json:async()=>({error:'Financial access revoked'})};return{ok:true,status:200,json:()=>new Promise(resolve=>{financeRelease=resolve;})};}
 const to=new Intl.DateTimeFormat('en-CA',{timeZone:'Africa/Lagos',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date());
 return{ok:true,status:200,json:async()=>({scope:{branchId:query.get('branchId'),label:'Authorised branch',from:to.slice(0,8)+'01',to},allowed:['orders','finance','inventory'],orders:{count:3,statuses:[{status:'placed',count:3}]},revenue:250000,trend:[],recent:{rows:[],hasMore:false,page:1},operations:{},branches:[{id:'lagos',name:'Lagos'}],errors:{},generatedAt:new Date().toISOString()})};}) as any;
 const figures={finance:{verifiedCompletedRevenueKobo:123400,recordedExpensesKobo:0,netProfitKobo:null},holds:[],alerts:[]};
 const refresh=()=>renderer.root.findAllByType('button').find((b:any)=>text(b.props.children).includes('Refresh'));
 const kpis=()=>renderer.root.findAll((n:any)=>n.props.className==='ac-financial-kpis');
 try{
  await act(async()=>{renderer=create(React.createElement(Dashboard,{user:{id:'owner-A',role:'owner',name:'Synthetic owner'}}));});
  assert.equal(kpis().length,0,'main content remains in one loading stage while finance is pending');assert(financeRelease);assert.equal(refresh().props.disabled,true);
  await act(async()=>{financeRelease!(figures);});assert.equal(kpis().length,1);assert.match(text(renderer.toJSON()),/₦1,234/);assert.match(text(renderer.toJSON()),/₦0/);assert.match(text(renderer.toJSON()),/Cost evidence incomplete/);
  const body=text(renderer.toJSON());assert.doesNotMatch(body,/Loading stock holds|Loading Net profit|Loading Recorded expenses/);
  await act(async()=>{void refresh().props.onClick();});assert.equal(kpis().length,1);assert.match(text(renderer.toJSON()),/₦1,234/);assert.match(text(renderer.toJSON()),/Refreshing…/);
  await act(async()=>{financeRelease!(figures);});assert.equal(kpis().length,1);
  financeStage='failure';await act(async()=>refresh().props.onClick());assert.match(text(renderer.toJSON()),/Last verified figures for this scope/);assert.match(text(renderer.toJSON()),/₦1,234/);
  const branch=renderer.root.findAllByType('select').find((n:any)=>n.props['aria-label']==='Dashboard branch');await act(async()=>branch.props.onChange({target:{value:'lagos'}}));assert.doesNotMatch(text(renderer.toJSON()),/₦1,234/,'previous scope values must never appear in the new scope');assert.match(text(renderer.toJSON()),/Unavailable/);
  financeStage='forbidden';await act(async()=>refresh().props.onClick());assert.equal(kpis().length,0);assert.match(text(renderer.toJSON()),/Financial access revoked/);assert.doesNotMatch(text(renderer.toJSON()),/₦1,234/);
 }finally{if(renderer)await act(async()=>renderer.unmount());Object.assign(globalThis,previous);}
});
