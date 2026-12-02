import fs from 'node:fs/promises';import path from 'node:path';import os from 'node:os';import assert from 'node:assert/strict';import {execFile} from 'node:child_process';import {promisify} from 'node:util';import {createHash,randomUUID} from 'node:crypto';
const exec=promisify(execFile),mode=process.argv[2],dir='.data/seamless-release/',out='docs/seamless-ordering/evidence/',origin='https://easygas-client-demo.vercel.app';assert(['before','candidate','stable','cleanup'].includes(mode));
const candidate=JSON.parse(await fs.readFile(dir+'candidate-config.json','utf8').catch(()=>'{}')).url,base=mode==='candidate'?candidate:origin;
let sessions=JSON.parse(await fs.readFile(dir+'sessions.json','utf8').catch(()=>'{}'));const save=()=>fs.writeFile(dir+'sessions.json',JSON.stringify(sessions),{mode:0o600});
const report={mode,base,status:'RUNNING',businessWrites:0,checks:[]};const pass=(id,detail)=>{report.checks.push({id,detail,status:'PASS'});console.log('PASS '+id+': '+detail)};
async function transport(route,options){if(mode!=='candidate')return fetch(base+route,{...options,signal:AbortSignal.timeout(45000)});const temp=await fs.mkdtemp(path.join(os.tmpdir(),'easygas-accept-host-'));try{const config=path.join(temp,'request.cfg'),output=path.join(temp,'response'),lines=['silent','show-error','max-time = 45','request = '+JSON.stringify(options.method),'output = '+JSON.stringify(output),'write-out = "%{http_code}"'];for(const[k,v]of Object.entries(options.headers))lines.push('header = '+JSON.stringify(k+': '+v));if(options.body){const body=path.join(temp,'body');await fs.writeFile(body,options.body,{mode:0o600});lines.push('data-binary = '+JSON.stringify('@'+body))}await fs.writeFile(config,lines.join('\n')+'\n',{mode:0o600});const r=await exec('vercel',['curl',route,'--deployment',base,'--scope','onaopemipos-projects','--','--config',config],{cwd:path.resolve(dir+'source'),timeout:60000,maxBuffer:10000});const responseText=await fs.readFile(output,'utf8');return{status:Number(r.stdout.trim().match(/(\d{3})$/)?.[1]),text:async()=>responseText}}finally{await fs.rm(temp,{recursive:true,force:true})}}
async function call(role,action,body){const r=await transport('/api/'+action,{method:body===undefined?'GET':'POST',headers:{origin,'content-type':'application/json','x-easygas-client':'native',...(sessions[role]?{authorization:'Bearer '+sessions[role]}:{})},...(body===undefined?{}:{body:JSON.stringify(body)})});return{status:r.status,data:JSON.parse(await r.text())}}
async function ok(role,action,body){const r=await call(role,action,body);assert.equal(r.status,200,role+' '+action+': '+r.status+' '+(r.data.error??''));return r.data}
const canonical=v=>Array.isArray(v)?v.map(canonical):v&&typeof v==='object'?Object.fromEntries(Object.entries(v).filter(([k])=>!['checkedAt','asOf','generatedAt','observedAt','serverTime','driver_last_seen_at'].includes(k)).sort(([a],[b])=>a.localeCompare(b)).map(([k,v])=>[k,canonical(v)])):v;const hash=v=>createHash('sha256').update(JSON.stringify(canonical(v))).digest('hex');
async function snapshot(){
 const calls=await Promise.allSettled(['orders','bookings','inventory','finance.ledger','fleet.summary','policies'].map(a=>ok(a==='policies'?'':'owner',a)));
 for(const r of calls)if(r.status==='rejected')throw r.reason;
 const [orders,bookings,stock,ledger,fleet,policies]=calls.map(r=>r.value);
 return{orders:hash(orders),bookings:hash(bookings),stock:hash(stock),ledger:hash(ledger),policies:hash(policies),fleet:hash({vehicles:fleet.vehicles,trips:fleet.trips.map(t=>Object.fromEntries(['id','driver_id','vehicle_id','ended_at','version'].map(k=>[k,t[k]])))})}
}
try{if(mode==='cleanup'){for(const role of Object.keys(sessions)){assert.equal((await call(role,'logout',{})).status,200);assert.equal((await call(role,'me')).status,401);delete sessions[role];await save()}pass('SEAM-H-CLEANUP','Only verifier-owned sessions revoked. User Expo and other sessions retained.')}else{
 if(mode==='before'){const creds=JSON.parse(await fs.readFile('.data/demo-test-logins-20261110.json','utf8'));assert.equal(creds.project,'easygas-client-demo');for(const role of ['owner','driver','technician','customer']){const c=creds.accounts.find(c=>c.role===role),r=await call('','login',{identifier:c.email,password:c.password});assert.equal(r.status,200);sessions[role]=r.data.token;await save();assert.equal((await ok(role,'me')).user.role,role)}}
 assert.deepEqual(await ok('','status'),{status:'ready',scope:'demo'});assert.equal((await ok('owner','production.readiness')).recommendation,'NO-GO');pass('SEAM-H-READY','Demo ready; original production NO-GO unchanged.');
 const before=await snapshot();
 if(mode!=='before'){
  const unknown=randomUUID();
  const depart={orderId:unknown,version:0,manifest:{items:[],gas:[],serials:[]},loadConfirmed:true,operationKey:randomUUID()};
  assert.equal((await call('driver','driver.depart',depart)).status,404);
  assert.equal((await call('driver','driver.depart',{...depart,loadConfirmed:false,operationKey:randomUUID()})).status,400);
  assert.equal((await call('','driver.depart',depart)).status,401);
  assert.equal((await call('customer','account.repeat-order',{orderId:unknown})).status,404);
  assert.equal((await call('driver','account.repeat-order',{orderId:unknown})).status,403);
  assert.equal((await call('owner','delivery.coverage.confirm',{orderId:unknown,locationVersion:1,reason:'Synthetic nonexistent-order denial probe only',operationKey:randomUUID()})).status,404);
  assert.equal((await call('customer','dispatch.centre?date='+new Date().toISOString().slice(0,10)+'&tab=payment')).status,403);
  pass('SEAM-H-GUARDS','New actions are live: unknown/foreign and missing physical confirmation requests denied; no real order accepted, departed, paid or changed.');

 }
 assert.deepEqual(await snapshot(),before);pass('SEAM-H-PRESERVE','Orders, bookings, stock, ledger, policies and fleet unchanged during verification window.');
}report.status='PASS'}catch(e){report.status='FAIL';report.error=e.message;console.error(e.message);process.exitCode=1}finally{report.finishedAt=new Date().toISOString();await fs.writeFile(out+mode+'-hosted.json',JSON.stringify(report,null,2)+'\n')}
