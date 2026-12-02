// Disposable loopback browser QA. No business database, real payment provider or messages.
import 'next/dist/server/node-environment.js';
import next from 'next';
import {createServer} from 'node:http';
import {mkdir,writeFile} from 'node:fs/promises';
import {phonePaymentFixture} from '../tests/helpers/phone-order-payment-fixture';
import {paySyntheticPhoneOrder} from '../tests/helpers/phone-prepayment';
import {hashPassword} from '../apps/web/lib/auth';
import {one,localSchemaRevision} from '../apps/web/lib/db';
if(process.env.DATABASE_URL||process.env.NODE_ENV==='production')throw Error('Disposable in-memory preview only');
const f=await phonePaymentFixture();await f.start();
const password='Synthetic-order-browser-only-123!';
for(const [role,a]of Object.entries(f.actors) as any[])await f.db.query('UPDATE users SET name=$1,email=$2,password_hash=$3,verified=true WHERE id=$4',[role==='customer'?'Synthetic browser customer':role,role+'@order-browser.example.test',hashPassword(password),a.id]);
await f.db.query("UPDATE users SET contact_phone='+2348012345678' WHERE id=$1",[f.actors.customer.id]);
(globalThis as any).easygasDb=Promise.resolve(f.db);(globalThis as any).easygasLocalVersion=localSchemaRevision;
process.env.APP_URL='http://127.0.0.1:3164';process.env.EASYGAS_BACKGROUND_JOBS='false';process.env.EASYGAS_CLIENT_DEMO='true';delete process.env.EASYGAS_EMAIL_ENABLED;delete process.env.EASYGAS_WHATSAPP_ENABLED;
const app=next({dev:true,hostname:'127.0.0.1',port:3164,dir:'.data/full-order-browser/source/apps/web',conf:{distDir:'.next-order-workflow',serverExternalPackages:['@electric-sql/pglite','pg']}});await app.prepare();
let load:any;
async function step(op:string){
 const latest=await one(f.db,'SELECT id FROM orders ORDER BY created_at DESC LIMIT 1');if(!latest)throw Error('Create a synthetic order first');const o=await f.snapshot(latest.id);
 for(const role of op==='pay'?['owner']:['inventory','driver'])await f.call(role,'reauth',{password});
 if(op==='pay'){
  const link=await f.call('owner','order.phone.payment.create',{orderId:o.id});
  await paySyntheticPhoneOrder(f,{id:o.id,paymentLink:link});
 }else if(op==='pickup'){
  await f.ack(o);const trip=await f.trip();load=await f.run('inventory','bulk.load.issue',{tripId:trip.id,meterId:f.meter.id,grams:10000,meterReadingGrams:100000,orderIds:[o.id],reason:'Synthetic browser vehicle load'});
  await f.run('driver','bulk.load.acknowledge',{loadId:load.id,version:1,returnGrams:10000,meterReadingGrams:100000,reason:'Synthetic independent driver acknowledgement'});await f.pickup(o);
 }else if(op==='supply'){
  await f.run('driver','delivery.arrived',{orderId:o.id,version:o.tracking_version,reason:'Synthetic browser doorstep arrival'});
  await f.run('driver','bulk.dispense',{loadId:load.id,version:2,orderId:o.id,meterReadingGrams:106000,reason:'Synthetic browser measured6000g supply'});await f.proof(o);
 }else throw Error('Unknown fixture step');
 return {status:(await f.snapshot(o.id)).status,operation:op};
}
const handler=app.getRequestHandler();createServer(async(req,res)=>{
 if(req.url?.startsWith('/__qa/')){
  res.setHeader('Content-Type','application/json');res.setHeader('Cache-Control','no-store');
  try{
   if(req.method==='POST'&&req.url.startsWith('/__qa/step/')){res.end(JSON.stringify(await step(req.url.slice('/__qa/step/'.length))));return;}
   if(req.method==='GET'&&req.url==='/__qa/state'){const o=await one(f.db,'SELECT id,reference,status,payment_status,tracking_version FROM orders ORDER BY created_at DESC LIMIT 1');res.end(JSON.stringify({order:o,loadId:load?.id}));return;}
   res.statusCode=404;res.end('{}');
  }catch(e:any){res.statusCode=500;res.end(JSON.stringify({error:e.message}));}return;
 }
 await handler(req,res);
}).listen(3164,'127.0.0.1',()=>console.log('Disposable canonical order browser preview ready on3164'));
await mkdir('.data/full-order-browser',{recursive:true});await writeFile('.data/full-order-browser/account.json',JSON.stringify({email:'owner@order-browser.example.test',password,customer:'08012345678'}),{mode:0o600});
