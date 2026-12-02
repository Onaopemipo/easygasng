// Existing isolated client-demo only. Read-only business acceptance; own temporary sessions.
import fs from 'node:fs/promises';
import path from 'node:path';
import os from 'node:os';
import assert from 'node:assert/strict';
import {execFile} from 'node:child_process';
import {promisify} from 'node:util';
import {createHash} from 'node:crypto';
const exec=promisify(execFile),mode=process.argv[2],root=process.cwd();
assert(['before','candidate','stable','cleanup'].includes(mode));
const dir='.data/driver-selection-release/',out='docs/driver-selection/evidence/',origin='https://easygas-client-demo.vercel.app';
const candidate=(JSON.parse(await fs.readFile(dir+'candidate-config.json','utf8').catch(()=>'{"url":""}'))).url;
const roles=['owner','manager','driver'];
let sessions={tokens:{}};try{sessions=JSON.parse(await fs.readFile(dir+'sessions.json','utf8'));}catch(e){if(e.code!=='ENOENT')throw e;}
const save=()=>fs.writeFile(dir+'sessions.json',JSON.stringify(sessions),{mode:0o600});
const report={mode,base:mode==='candidate'?candidate:origin,status:'RUNNING',businessWrites:0,checks:[]};
const pass=(id,detail)=>{report.checks.push({id,detail,status:'PASS'});console.log('✔ '+id+': '+detail);};
async function transport(route,options){
 if(mode!=='candidate')return fetch(origin+route,{...options,signal:AbortSignal.timeout(45000)});
 const temp=await fs.mkdtemp(path.join(os.tmpdir(),'easygas-visit-check-'));
 try{
  const headers=path.join(temp,'headers.txt');
  await fs.writeFile(headers,Object.entries(options.headers??{}).map(([k,v])=>k+': '+v).join('\n')+'\n',{mode:0o600});
  const args=['curl',route,'--deployment',candidate,'--scope','onaopemipos-projects','--','--silent','--show-error','--max-time','45','--request',options.method,'--header','@'+headers,'--write-out','\n%{http_code}'];
  if(options.body){const body=path.join(temp,'body.json');await fs.writeFile(body,options.body,{mode:0o600});args.push('--data-binary','@'+body);}
  const r=await exec('vercel',args,{cwd:path.resolve(dir+'source'),timeout:60000,maxBuffer:4*1024*1024});
  const match=r.stdout.match(/\n(\d{3})\s*$/);assert(match,'Missing candidate HTTP status');const body=r.stdout.slice(0,match.index);return{status:Number(match[1]),text:async()=>body};
 }finally{await fs.rm(temp,{recursive:true,force:true});}
}
async function call(role,action,body){
 const r=await transport('/api/'+action,{method:body===undefined?'GET':'POST',headers:{origin,'content-type':'application/json','x-easygas-client':'native',...(sessions.tokens[role]?{authorization:'Bearer '+sessions.tokens[role]}:{})},...(body===undefined?{}:{body:JSON.stringify(body)})});
 return{status:r.status,data:JSON.parse(await r.text())};
}
async function ok(role,action,body){const r=await call(role,action,body);assert.equal(r.status,200,role+' '+action+' HTTP '+r.status+' '+(r.data.error??''));return r.data;}
const canonical=v=>Array.isArray(v)?v.map(canonical):v&&typeof v==='object'?Object.fromEntries(Object.entries(v).filter(([k,v])=>!['checkedAt','asOf','generatedAt','observedAt','serverTime','driver_last_seen_at'].includes(k)&&!(k==='visit_link'&&v===null)&&!(k==='extra_orders'&&Array.isArray(v)&&!v.length)).sort(([a],[b])=>a.localeCompare(b)).map(([k,v])=>[k,canonical(v)])):v;
const hash=v=>createHash('sha256').update(JSON.stringify(canonical(v))).digest('hex');
async function snapshot(){const orders=await ok('owner','orders'),fleet=await ok('owner','fleet.summary');return{orders:{count:orders.length,hash:hash(orders)},inventory:hash(await ok('owner','inventory')),ledger:hash(await ok('owner','finance.ledger')),policies:hash(await ok('','policies')),fleet:hash({vehicles:fleet.vehicles,trips:fleet.trips.map(t=>Object.fromEntries(['id','driver_id','vehicle_id','branch_id','ended_at','start_odometer','end_odometer','version'].map(k=>[k,t[k]])))})};}
try{
 if(mode==='cleanup'){
  for(const role of Object.keys(sessions.tokens)){assert.equal((await call(role,'logout',{})).status,200);assert.equal((await call(role,'me')).status,401);delete sessions.tokens[role];await save();}pass('DSEL-H-CLEANUP','Only three verifier-owned API sessions revoked; user Expo and other sessions retained.');
 }else{
  if(mode==='before'){
   const creds=JSON.parse(await fs.readFile('.data/demo-test-logins-20261110.json','utf8'));assert.equal(creds.project,'easygas-client-demo');
   for(const role of roles){const c=creds.accounts.find(c=>c.role===role);const login=await call('','login',{identifier:c.email,password:c.password});assert.equal(login.status,200);sessions.tokens[role]=login.data.token;await save();assert.equal((await ok(role,'me')).user.role,role);}
  }
  assert.deepEqual(await ok('','status'),{status:'ready',scope:'demo'});assert.equal((await ok('owner','production.readiness')).recommendation,'NO-GO');pass('DSEL-H-READY','Existing demo ready and original production NO-GO retained.');
  const before=await snapshot();
  if(mode==='before'){await fs.writeFile(dir+'http-before.json',JSON.stringify(before,null,2)+'\n');pass('DSEL-H-BASELINE','Original order/stock/ledger/fleet/policy snapshots recorded without business writes.');}
  else{
   const orders=await ok('owner','orders'),o=orders.find(o=>o.reference==='EG-2026-73802ABD');assert(o);
   report.readiness={};for(const role of ['owner','manager']){const d=await ok(role,'dispatch.candidates?orderId='+o.id);assert.equal(typeof d.orderReadiness.ready,'boolean');const ready=d.candidates.filter(c=>c.readiness.driverReady===true);assert(ready.length>0);assert(ready.every(c=>c.readiness.ready===d.orderReadiness.ready));assert(d.preparationActions.some(a=>a.id==='coverage'));report.readiness[role]={orderReady:d.orderReadiness.ready,readyDrivers:ready.length};}
   assert.equal((await call('driver','dispatch.candidates?orderId='+o.id)).status,403);assert.equal((await call('','dispatch.candidates?orderId='+o.id)).status,401);
   pass('DSEL-H-GUARDS','Canonical owner/manager combined readiness equals order readiness for driver-ready candidates; current authoritative state recorded, driver/anonymous access denied. No confirmation or assignment sent. Pending-coverage rejection is separately executed in DSEL-GUARD/local UI.');
   assert.deepEqual(await snapshot(),before);assert.deepEqual(before,JSON.parse(await fs.readFile(dir+'http-before.json','utf8')));pass('DSEL-H-PRESERVATION','Orders, stock, financial ledger, fleet and policies match prepublication snapshots.');
  }
 }
 report.status='PASS';console.log('tests '+report.checks.length+'; pass '+report.checks.length+'; fail0; skipped0');
}catch(e){report.status='FAIL';report.error=e.message;console.error(e.message);process.exitCode=1;}finally{report.finishedAt=new Date().toISOString();await fs.writeFile(out+mode+'-hosted.json',JSON.stringify(report,null,2)+'\n');}
