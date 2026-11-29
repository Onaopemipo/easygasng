import fs from 'node:fs/promises';import assert from 'node:assert/strict';import {createHash,randomUUID} from 'node:crypto';
const base='https://easygas-client-demo.vercel.app',priv='.data/philip-reward-test/',out='docs/philip-reward-test/evidence/',mode=process.argv[2],email='philipmuyiwa@gmail.com';assert(['prepare','credit','verify'].includes(mode));
const write=async(p,v)=>fs.writeFile(p,JSON.stringify(v,null,2)+'\n',{mode:0o600});const hash=v=>createHash('sha256').update(JSON.stringify(v)).digest('hex');
let token;async function api(action,input){const r=await fetch(base+'/api/'+action,{method:input===undefined?'GET':'POST',headers:{origin:base,'content-type':'application/json','x-easygas-client':'native',...(token?{authorization:'Bearer '+token}:{})},...(input===undefined?{}:{body:JSON.stringify(input)}),signal:AbortSignal.timeout(45000)});const d=await r.json();if(r.status!==200)throw Error(action+' failed: '+r.status+' '+JSON.stringify(d));return d;}
const md=await fs.readFile('.data/demo-staff-logins-qa-ac7e0495.md','utf8');const cells=md.split('\n').find(l=>l.includes('owner.qa-ac7e0495@demo.easygas.invalid')).split('|').map(s=>s.trim().replaceAll('`',''));
try{
 token=(await api('login',{identifier:cells[2],password:cells[3]})).token;assert(token);const directory=await api('customers.manage'),customer=directory.customers.find(c=>c.email.toLowerCase()===email);assert(customer?.active,'No active customer matches the supplied email');assert.equal(customer.branch_id,'lagos');const ref=customer.public_customer_id;
 const target=(await api('rewards.customers?scope=lagos&query='+ref)).customers.find(c=>c.public_customer_id===ref);assert(target);assert.equal(target.id,customer.id);assert.equal(target.branch_id,'lagos');
 if(mode==='prepare'){
  let operation;try{operation=JSON.parse(await fs.readFile(priv+'operation.json','utf8'));}catch(e){if(e.code!=='ENOENT')throw e;operation={operationKey:randomUUID(),scope:'lagos',value:{customerId:target.id,customerPublicId:ref,points:100,reason:'Demo QA100-point credit to verify Philip customer-app balance,27 November2026.',evidence:'Explicit user-requested demo acceptance; no purchase or receipt claimed.'},reason:'User authorised Philip reward points and app visibility test after Lagos default migration.'};await write(priv+'operation.json',operation);}
  assert.equal(operation.value.customerId,target.id);await write(priv+'target.json',customer);
  let matching=null;
  for(const file of ['.data/mobile-demo-credentials.json','.data/demo-test-logins-20261110.json','.data/customer-account-qa.json']){const d=JSON.parse(await fs.readFile(file,'utf8'));const accounts=Array.isArray(d.accounts)?d.accounts:[d];for(const a of accounts){if(String(a.email??a.identifier??'').toLowerCase()===customer.email.toLowerCase()&&a.password)matching={email:customer.email,password:a.password};}}
  if(matching)await write(priv+'customer-login.json',matching);
  console.log(JSON.stringify({prepared:true,publicReference:ref,name:target.name,branch:'lagos',matchingSavedCustomerLogin:!!matching}));
 }else{
  const payload=JSON.parse(await fs.readFile(priv+'operation.json','utf8'));assert.equal(payload.value.customerId,target.id);assert.equal(payload.value.points,100);
  await api('reauth',{password:cells[3]});let outcome=await api('rewards.add.operation?key='+payload.operationKey);let snapshot;
  if(outcome.status==='NOT_FOUND'){
   assert.equal(mode,'credit','No existing award to verify');const rewards=await api('rewards.report');snapshot={others:hash(rewards.ledger.filter(r=>r.customer_id!==target.id)),approvals:hash(await api('approvals')),settings:hash(await api('settings?scope=lagos')),finance:hash(await api('finance.ledger'))};await write(priv+'before.json',snapshot);
   const added=await api('rewards.add',payload);await write(priv+'addition-result.json',added);outcome=await api('rewards.add.operation?key='+payload.operationKey);
  }
  assert.equal(outcome.status,'COMMITTED');const replay=mode==='credit'?await api('rewards.add',payload):null;
  const audit=(await api('audit?view=paged&pageSize=100&q='+payload.operationKey)).rows.filter(r=>r.action==='rewards.points.added'&&r.target===target.id);assert.equal(audit.length,1);const event=audit[0];assert.equal(event.detail.points,100);assert.equal(event.detail.balanceAfter-event.detail.balanceBefore,100);if(replay){assert.equal(replay.entryId,event.detail.entryId);assert.equal(replay.balance,event.detail.balanceAfter);}
  const rewards=await api('rewards.report'),net=rewards.ledger.filter(r=>r.customer_id===target.id).reduce((n,r)=>n+Number(r.net_points),0);assert.equal(net,event.detail.balanceAfter);
  snapshot=JSON.parse(await fs.readFile(priv+'before.json','utf8'));assert.equal(hash(rewards.ledger.filter(r=>r.customer_id!==target.id)),snapshot.others);assert.equal(hash(await api('approvals')),snapshot.approvals);assert.equal(hash(await api('settings?scope=lagos')),snapshot.settings);assert.equal(hash(await api('finance.ledger')),snapshot.finance);
  const report={status:'PASS',base,publicReference:ref,name:target.name,branchId:'lagos',pointsAdded:100,balanceBefore:event.detail.balanceBefore,balanceAfter:event.detail.balanceAfter,entryId:event.detail.entryId,operationKey:payload.operationKey,auditId:event.id,auditCount:1,actor:event.actor,createdAt:event.created_at,replayedWithoutDuplicate:!!replay,verifiedOtherRewardsUnchanged:true,approvalsSettingsFinanceUnchanged:true,customerAppVerified:false};await write(out+'admin-addition.json',report);console.log(JSON.stringify({status:'PASS',pointsAdded:100,balanceBefore:report.balanceBefore,balanceAfter:report.balanceAfter,auditCount:1,replayedWithoutDuplicate:!!replay}));
 }
}finally{if(token)await api('logout',{});}
