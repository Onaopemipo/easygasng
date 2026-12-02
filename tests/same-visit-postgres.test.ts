import test from 'node:test';import assert from 'node:assert/strict';import {Pool} from 'pg';import {type DB,one} from '../apps/web/lib/db';import {id} from '../apps/web/lib/auth';import {dispatchJourneyFixture} from './helpers/dispatch-journey-fixture';
const enabled=process.env.EASYGAS_ENABLE_LOCAL_PG_TESTS==='yes'&&!!process.env.EASYGAS_TEST_POSTGRES_URL;
test('VISIT-PG: independent connections serialize duplicate extra-order creation and competing vehicle stock without duplicate charges or overselling',{skip:enabled?false:'Explicit disposable PostgreSQL required'},async()=>{
 const url=new URL(process.env.EASYGAS_TEST_POSTGRES_URL!);assert(['127.0.0.1','localhost'].includes(url.hostname)&&url.pathname.startsWith('/easygas_test')&&!process.env.DATABASE_URL);
 const schema='easygas_test_visit_'+id().replaceAll('-',''),admin=new Pool({connectionString:String(url),max:1});await admin.query(`CREATE SCHEMA ${schema}`);
 const pool=new Pool({connectionString:String(url),max:4,options:`-c search_path=${schema},pg_catalog -c statement_timeout=15000 -c lock_timeout=5000`});
 const db:DB={query:(q,p)=>pool.query(q,p),exec:q=>pool.query(q),transaction:async fn=>{const c=await pool.connect();try{await c.query('BEGIN');const r=await fn({query:(q,p)=>c.query(q,p),exec:q=>c.query(q)});await c.query('COMMIT');return r;}catch(e){await c.query('ROLLBACK');throw e;}finally{c.release();}}};const env={...process.env};
 try{
  const f=await dispatchJourneyFixture(db),parent=await f.make(false,'cash_on_delivery');await f.prepare(parent);const trip=await f.start();await f.assign(parent);
  const common={evidence:'Synthetic independently counted manifest',reason:'Synthetic concurrent same-visit test'};
  const m=await f.run('inventory','manifest.issue',{tripId:trip.id,productId:'hose',quantity:3,unitWeightGrams:500,serialIds:[],...common});await f.run('driver','manifest.acknowledge',{manifestId:m.id,version:1,quantity:3,serialIds:[],...common});
  const p=await f.snapshot(parent.id);const cart={parentOrderId:p.id,version:Number(p.tracking_version),items:[{productId:'hose',quantity:1}],gasLines:[]};
  const q=await f.call('owner','order.visit.quote',cart),d={...cart,quoteHash:q.quoteHash,requestKey:id(),reason:'Synthetic same request retried on independent connections'};
  const duplicate=await Promise.all([f.call('owner','order.visit.create',d),f.call('owner','order.visit.create',d)]);assert.equal(duplicate[0].orderId,duplicate[1].orderId);assert.equal((await db.query('SELECT * FROM order_visit_links')).rows.length,1);
  const next={...cart,items:[{productId:'hose',quantity:2}]},q2=await f.call('owner','order.visit.quote',next);
  const results=await Promise.allSettled([id(),id()].map(requestKey=>f.call('owner','order.visit.create',{...next,quoteHash:q2.quoteHash,requestKey,reason:'Synthetic competing last two vehicle units'})));
  assert.equal(results.filter(r=>r.status==='fulfilled').length,1);assert.equal(results.filter(r=>r.status==='rejected').length,1);
  const load=await one(db,'SELECT available,reserved FROM vehicle_product_loads WHERE id=$1',[m.id]);assert.equal(Number(load!.available),0);assert.equal(Number(load!.reserved),3);
  const orders=(await db.query('SELECT o.delivery_kobo FROM orders o JOIN order_visit_links l ON l.order_id=o.id')).rows;assert.equal(orders.length,2);assert(orders.every(o=>Number(o.delivery_kobo)===0));
 }finally{process.env=env;await pool.end();await admin.query(`DROP SCHEMA ${schema} CASCADE`);await admin.end();}
});
