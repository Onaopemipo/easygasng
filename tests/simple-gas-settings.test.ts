import test from 'node:test';import assert from 'node:assert/strict';import {fixture} from './helpers/order-tracking-fixture';import {simpleGasGroups} from '../packages/business-rules/src/simple-gas-settings';import {settingsInputUnits,settingsInputDecimal,settingUnitValue} from '../packages/business-rules/src/settings-units';
test('SIMPLE29-UNITS: naira and percent edits round-trip exact integer kobo/basis points; malformed, excess precision and out-of-range inputs fail',()=>{
 for(const [text,units]of [['0.01',1],['1.10',110],['123456.78',12345678]] as const){assert.equal(settingsInputUnits(text),units);assert.equal(settingsInputUnits(settingsInputDecimal(units)),units);}
 assert.equal(settingsInputUnits('20',true),2000);assert.equal(settingUnitValue('maximumDiscountBps',2000),'20.00%');assert.equal(settingsInputUnits('',false,true),null);
 for(const raw of ['1e3','1.001','-1','Infinity','NaN','1,000',''])assert.throws(()=>settingsInputUnits(raw));assert.throws(()=>settingsInputUnits('100.01',true));
});
test('SIMPLE29-VIEW: default groups expose only gas-business controls; optional and protected controls remain in the original input',()=>{
 const rows=['gas.price_per_kg','delivery.fee','business.hours','payment.cod','location.lekki','dispatch.routing','service.installation','security.permissions','loyalty.policy'].map(key=>({key}));const before=JSON.stringify(rows),groups=simpleGasGroups(rows),keys=groups.flatMap(g=>g.settings.map(s=>s.key));assert.deepEqual(keys,['gas.price_per_kg','delivery.fee','business.hours','payment.cod','location.lekki']);assert.equal(JSON.stringify(rows),before);
});
test('SIMPLE29-AUTHORITY: real scoped checklist is read-only; wrong-branch/driver/revoked access denied; Admin price change activates once with audit',async()=>{
 const f=await fixture();try{
 const before=(await f.db.query('SELECT key,value,version FROM settings ORDER BY scope,key')).rows;
 const setup=await f.call('owner','settings.setup',{scope:'lagos'});assert.equal(setup.branch.id,'lagos');assert.equal(setup.checks.length,8);assert.equal(setup.checks.find((c:any)=>c.id==='payment').status,'review');assert.match(setup.checks.find((c:any)=>c.id==='payment').detail,/Cash on delivery is enabled/);
 assert.deepEqual((await f.db.query('SELECT key,value,version FROM settings ORDER BY scope,key')).rows,before);
 await assert.rejects(()=>f.call('driver','settings.setup',{scope:'lagos'}),e=>(e as any).status===403);await assert.rejects(()=>f.call('inventory','settings.setup',{scope:'other'}),e=>(e as any).status===403);
 await f.db.query("INSERT INTO staff_privilege_overrides(user_id,privilege,effect,role_at_change,branch_at_change,changed_by) VALUES($1,'approvals.manage','deny','owner','lagos',$1)",[f.actors.owner.id]);
 await assert.rejects(()=>f.call('owner','settings.setup',{scope:'lagos'}),/revoked/);await f.db.query('DELETE FROM staff_privilege_overrides WHERE user_id=$1',[f.actors.owner.id]);
 await f.call('owner','reauth',{password:'Tracking-fixture-only-123!'});const settings=await f.call('owner','settings',{scope:'lagos'}),s=settings.find((r:any)=>r.key==='gas.price_per_kg');
 const changed=await f.call('owner','setting.propose',{key:s.key,scope:'lagos',version:s.version,value:settingsInputUnits('1450.50'),reason:'Synthetic exact naira acceptance'});assert(changed.autoApproved);assert.equal(changed.status,'active');
 const row=(await f.db.query("SELECT value,version FROM settings WHERE key='gas.price_per_kg' AND scope='lagos'")).rows[0];assert.equal(row.value,145050);assert.equal(row.version,s.version+1);
 const approvals=(await f.db.query('SELECT * FROM approval_decisions WHERE request_id=$1',[changed.id])).rows;assert(approvals.length<=1);assert(approvals.every((r:any)=>r.approver_id===f.actors.owner.id));const audit=(await f.db.query('SELECT action,actor_id FROM audit_events WHERE target=$1',[changed.id])).rows;assert(audit.some((r:any)=>r.actor_id===f.actors.owner.id),'Admin confirmation is audited');
 await assert.rejects(()=>f.call('owner','setting.propose',{key:s.key,scope:'lagos',version:s.version,value:120000,reason:'Stale synthetic setting should fail'}),/changed|version|refresh/i);
 }finally{await f.db.close?.();}
});
