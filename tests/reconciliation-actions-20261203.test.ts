import {fixture as serviceFixture,begin} from './helpers/service-fixture';
import test from 'node:test';
import assert from 'node:assert/strict';
import {fixture} from './helpers/order-tracking-fixture';
import {actor,id,hashPassword,issueSession} from '../apps/web/lib/auth';
import {financialDocuments} from '../apps/web/lib/financial-documents';
import {invoiceSources} from '../apps/web/lib/invoice-sources';

test('REC03-DOCUMENTS: an empty historical snapshot remains counted and visible while valid documents load; amounts and issued records are never fabricated',async()=>{
  const f=await fixture();try{
    await f.call('owner','reauth',{password:'Tracking-fixture-only-123!'});
    const valid=await f.make();await f.call('owner','invoice.issue',{orderId:valid.id});
    const legacy=await f.make(),invoiceId=id();
    await f.db.query('INSERT INTO customer_invoices(id,order_id,customer_id,branch_id,total_kobo,snapshot,issued_by) SELECT $1,id,customer_id,branch_id,total_kobo,$2,$3 FROM orders WHERE id=$4',[invoiceId,'{}',f.actors.owner.id,legacy.id]);
    const user=await actor(f.db,f.actors.owner.token),result=await financialDocuments(f.db,user,{pageSize:8});
    assert.equal(result.total,2);assert.equal(result.rows.length,2);assert.equal(result.canManage,true);
    const bad=result.rows.find(r=>r.id===invoiceId)!;assert.equal(bad.model,null);assert.equal(bad.downloadUrl,null);assert.equal(bad.status,'Reconciliation required');assert.match(bad.issue!,/original issued snapshot/);assert.deepEqual(bad.source,{kind:'order',id:legacy.id,reference:bad.source!.reference});
    const good=result.rows.find(r=>r.id!==invoiceId)!;assert.ok(good.model);assert.match(good.downloadUrl!,/^\/api\/invoices\//);
    await assert.rejects(()=>financialDocuments(f.db,{...user,privilege_overrides:{'finance.view':'deny'}},{}),/revoked/);
    const filtered=await financialDocuments(f.db,user,{status:'Reconciliation required'});assert.equal(filtered.total,1);assert.equal(filtered.rows[0].id,invoiceId);
    assert.deepEqual((await f.db.query('SELECT snapshot FROM customer_invoices WHERE id=$1',[invoiceId])).rows[0].snapshot,{});
    await assert.rejects(()=>f.db.query('DELETE FROM customer_invoices WHERE id=$1',[invoiceId]),/immutable/);
    const customer=await actor(f.db,f.actors.customer.token);assert.equal((await financialDocuments(f.db,customer,{})).canManage,false);
  }finally{await f.db.close?.()}
});

test('REC03-SOURCES: source picker is bounded, literal, paged and excludes issued/cancelled sources; branch and role denials remain',async()=>{
  const f=await fixture();try{
    await f.call('owner','reauth',{password:'Tracking-fixture-only-123!'});
    const issued=await f.make();await f.call('owner','invoice.issue',{orderId:issued.id});
    for(let i=0;i<10;i++)await f.make();
    const user=await actor(f.db,f.actors.owner.token),first=await invoiceSources(f.db,user,{}),second=await invoiceSources(f.db,user,{page:2});
    assert.equal(first.total,10);assert.equal(first.rows.length,8);assert.equal(second.rows.length,2);assert(![...first.rows,...second.rows].some(r=>r.id===issued.id));
    assert.equal((await invoiceSources(f.db,user,{search:"%' OR 1=1 --"})).total,0);
    assert.equal((await invoiceSources(f.db,user,{kind:'service'})).total,0);
    const finance={...user,role:'finance',branch_id:'other'};assert.equal((await invoiceSources(f.db,finance,{})).total,0);
    await assert.rejects(()=>invoiceSources(f.db,{...finance,branch_id:null},{}),/branch is required/);
    await assert.rejects(()=>invoiceSources(f.db,{...user,privilege_overrides:{'finance.manage':'deny'}},{}),/revoked/);
    const customer=await actor(f.db,f.actors.customer.token);await assert.rejects(()=>invoiceSources(f.db,customer,{}),/permitted|authorised|permission/i);
    await assert.rejects(()=>invoiceSources(f.db,user,{page:0}));
  }finally{await f.db.close?.()}
});

test('REC03-PRIVILEGE: revoked invoice management cannot issue or correct and read-only source selection cannot create an invoice',async()=>{
  const f=await fixture();try{
    const uid=id();await f.db.query("INSERT INTO users(id,name,email,password_hash,role,branch_id) VALUES($1,'Synthetic finance',$2,$3,'finance','lagos')",[uid,uid+'@example.test',hashPassword('Tracking-fixture-only-123!')]);f.actors.finance={id:uid,token:await issueSession(f.db,uid)};
    const order=await f.make();await f.call('owner','reauth',{password:'Tracking-fixture-only-123!'});
    await f.call('owner','staff.privileges.save',{userId:uid,version:0,changes:[{privilege:'finance.manage',effect:'deny'}],reason:'Synthetic invoice authority revocation check'});
    for(const [action,input]of [['documents.sources',{}],['invoice.issue',{orderId:order.id}],['invoice.correction.propose',{orderId:order.id,kind:'void',amountKobo:1,reason:'Synthetic correction must remain denied',operationKey:id()}]]as const)
      await assert.rejects(()=>f.call('finance',action,input),/revoked/);
    assert.equal((await f.db.query('SELECT count(*)::int n FROM customer_invoices')).rows[0].n,0);
  }finally{await f.db.close?.()}
});

test('REC03-SERVICE: service picker uses the existing booking and saved draft; issuing excludes it without changing draft history',async()=>{
 const f=await serviceFixture();try{
  const b=await begin(f),before=await f.call('finance','documents.sources',{kind:'service'});assert(before.rows.some((r:any)=>r.id===b.id));
  const draft=await f.call('finance','invoice.service.draft.save',{bookingId:b.id,expectedRevision:0,dueDate:'2026-12-20',reason:'Synthetic reviewed invoice draft from reconciliation',operationKey:id()});assert.equal(draft.savedRevision.revision,1);
  await f.call('finance','invoice.service.issue',{bookingId:b.id,expectedDraftRevision:1});
  assert(!(await f.call('finance','documents.sources',{kind:'service'})).rows.some((r:any)=>r.id===b.id));
  const docs=await f.call('finance','documents.list',{});assert(docs.rows.some((r:any)=>r.source?.kind==='service'&&r.source.id===b.id&&r.model));
  assert.equal((await f.db.query('SELECT count(*)::int n FROM service_invoice_drafts WHERE booking_id=$1',[b.id])).rows[0].n,1);
 }finally{await f.db.close?.()}
});
