// Existing hosted app only. Creates verifier-owned sessions; no business writes.
import fs from 'node:fs/promises';
import path from 'node:path';
import os from 'node:os';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {execFile} from 'node:child_process';
import {promisify} from 'node:util';
const exec=promisify(execFile),mode=process.argv[2],origin='https://easygas-client-demo.vercel.app';
assert(['before','candidate','stable','cleanup'].includes(mode));
const dir='.data/transparent-logo-20261218',out='docs/design-system/transparent-logo-20261218/release';
await fs.mkdir(dir,{recursive:true});
const release=JSON.parse(await fs.readFile(dir+'/release.json','utf8').catch(()=>'{"candidateUrl":""}'));
const base=mode==='candidate'?release.candidateUrl:origin;
let sessions=JSON.parse(await fs.readFile(dir+'/sessions.json','utf8').catch(()=>'{}'));
const save=()=>fs.writeFile(dir+'/sessions.json',JSON.stringify(sessions),{mode:0o600});
async function transport(route,options){
 if(mode!=='candidate')return fetch(base+route,{...options,signal:AbortSignal.timeout(45000)});
 const temp=await fs.mkdtemp(path.join(os.tmpdir(),'easygas-aurora-check-'));
 try{
  const config=path.join(temp,'curl.cfg'),body=path.join(temp,'response');
  const lines=['silent','show-error','max-time = 45','request = '+JSON.stringify(options.method),'output = '+JSON.stringify(body),'write-out = "%{http_code}"'];
  for(const[k,v]of Object.entries(options.headers))lines.push('header = '+JSON.stringify(k+': '+v));
  if(options.body){const request=path.join(temp,'request');await fs.writeFile(request,options.body,{mode:0o600});lines.push('data-binary = '+JSON.stringify('@'+request));}
  await fs.writeFile(config,lines.join('\n'),{mode:0o600});
  const response=await exec('vercel',['curl',route,'--deployment',base,'--scope','onaopemipos-projects','--','--config',config],{timeout:60000,maxBuffer:2**22});
  const responseBody=await fs.readFile(body,'utf8');
  return{status:Number(response.stdout.trim().match(/(\d{3})$/)?.[1]),text:async()=>responseBody};
 }finally{await fs.rm(temp,{recursive:true,force:true});}
}
async function call(role,action,data){const response=await transport('/api/'+action,{method:data===undefined?'GET':'POST',headers:{origin,'content-type':'application/json','x-easygas-client':'native',...(sessions[role]?{authorization:'Bearer '+sessions[role]}:{})},...(data===undefined?{}:{body:JSON.stringify(data)})});return{status:response.status,data:JSON.parse(await response.text())};}
async function ok(role,action,data){const r=await call(role,action,data);assert.equal(r.status,200,role+' '+action+' HTTP '+r.status);return r.data;}
const canonical=x=>Array.isArray(x)?x.map(canonical):x&&typeof x==='object'?Object.fromEntries(Object.entries(x).filter(([k])=>!['checkedAt','asOf','generatedAt','observedAt','serverTime','driver_last_seen_at','lastSeenAt'].includes(k)).sort(([a],[b])=>a.localeCompare(b)).map(([k,v])=>[k,canonical(v)])):x;
const hash=x=>createHash('sha256').update(JSON.stringify(canonical(x))).digest('hex');
const cases=[];const pass=(id,detail)=>{cases.push({id,status:'PASS',detail});console.log('✔ '+id+': '+detail);};
const roles=['owner','manager','finance','driver','technician','customer'];
let status='PASS',failure;
try{
 if(mode==='cleanup'){
  for(const role of Object.keys(sessions)){await ok(role,'logout',{});delete sessions[role];await save();}
  pass('COL16-H-CLEANUP','Only verifier-owned sessions revoked.');
 }else{
  if(mode==='before'){
   const creds=JSON.parse(await fs.readFile(process.env.EASYGAS_QA_CREDENTIALS,'utf8'));
   assert.equal(creds.project,'easygas-client-demo');
   for(const role of roles){if(sessions[role])continue;const c=creds.accounts.find(a=>a.role===role);assert(c);const result=await ok('','login',{identifier:c.email,password:c.password});sessions[role]=result.token;await save();}
  }
  assert.deepEqual(await ok('','status'),{status:'ready',scope:'demo'});
  assert.equal((await ok('owner','payments/paystack/configuration')).environment,'test');
  assert.equal((await ok('owner','production.readiness')).recommendation,'NO-GO');
  pass('COL16-H-READY','Existing hosted backend ready; provider mode and existing production holds preserved.');
  for(const role of roles){const me=await ok(role,'me');assert.equal(me.user.role,role);}
  assert.equal((await call('','orders')).status,401);
  for(const role of ['driver','technician','customer'])assert.equal((await call(role,'finance.ledger')).status,403);
  assert.equal((await call('customer','fleet.summary')).status,403);
  pass('COL16-H-ROLE-DENIAL','Six existing roles authenticate; anonymous, customer and field finance/fleet denials retained.');
  const nav=await ok('owner','navigation');assert.equal(nav.allowed.length,31);
  const orders=await ok('owner','orders'),inventory=await ok('owner','inventory'),ledger=await ok('owner','finance.ledger?limit=500'),fleet=await ok('owner','fleet.summary');
  assert(Array.isArray(orders)&&Array.isArray(inventory)&&Array.isArray(fleet.vehicles));
  pass('COL16-H-WORKING-READS','All31 owner menus and actual order, inventory, ledger and fleet APIs available.');
  assert.equal((await call('owner','order.assisted.create',{})).status,400);
  assert.equal((await call('customer','order.assisted.create',{})).status,403);
  pass('COL16-H-VALIDATION','Real phone-order mutation rejects malformed input and unauthorised role before business writes.');
  const snapshot={orders:hash(orders),inventory:hash(inventory),ledger:hash(ledger),fleet:hash({vehicles:fleet.vehicles,trips:fleet.trips.map(t=>({id:t.id,driver:t.driver_id,vehicle:t.vehicle_id,branch:t.branch_id,started:t.started_at,ended:t.ended_at,nextSequence:t.nextSequence}))}),policies:hash(await ok('','policies'))};
  if(mode==='before')await fs.writeFile(dir+'/business-before.json',JSON.stringify(snapshot));
  else assert.deepEqual(snapshot,JSON.parse(await fs.readFile(dir+'/business-before.json','utf8')));
  pass('COL16-H-DATA-PRESERVED','Order, inventory, ledger, vehicle/trip and policy hashes retained; verifier performs no business writes.');
 }
}catch(e){status='FAIL';failure=e.message;process.exitCode=1;console.error(failure);}
finally{await fs.writeFile(`${out}/${mode}-hosted.json`,JSON.stringify({status,total:cases.length,passed:cases.length,failed:status==='PASS'?0:1,cases,mode,base,businessWrites:0,...(failure?{failure}:{}),at:new Date().toISOString()},null,2)+'\n');}
