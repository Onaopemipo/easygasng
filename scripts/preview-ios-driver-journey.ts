/** Loopback-only, disposable canonical driver QA; never deploy this script. */
import 'next/dist/server/node-environment.js';
import {createServer} from 'node:http';
import {mkdir,writeFile} from 'node:fs/promises';
import {NextRequest} from 'next/server';
import {GET,POST} from '../apps/web/app/api/[action]/route';
import {POST as media} from '../apps/web/app/api/media/route';
import {phonePaymentFixture} from '../tests/helpers/phone-order-payment-fixture';
import {one,localSchemaRevision} from '../apps/web/lib/db';
if(process.env.DATABASE_URL||process.env.NODE_ENV==='production')throw Error('Disposable loopback QA only');
const f=await phonePaymentFixture();const trip=await f.start();const p=await f.makePhone();
await f.http('view',{linkId:p.linkId,token:p.token});await f.confirm(p);await f.pay(p);
await f.call('owner','delivery.coverage.confirm',{orderId:p.o.id,reason:'Synthetic iOS QA address checked against fixture coverage'});
await f.run('dispatcher','dispatch.assign',{orderId:p.o.id,driverId:f.actors.driver.id,version:(await f.snapshot(p.o.id)).tracking_version,prepare:true,reason:'Synthetic iOS QA assignment'});
const load=await f.run('inventory','bulk.load.issue',{tripId:trip.id,meterId:f.meter.id,grams:10000,meterReadingGrams:100000,orderIds:[p.o.id],reason:'Synthetic QA measured vehicle load'});
await f.run('driver','bulk.load.acknowledge',{loadId:load.id,version:1,returnGrams:10000,meterReadingGrams:100000,reason:'Synthetic QA driver observed measured load'});
process.env.APP_URL='http://127.0.0.1:3166';process.env.EASYGAS_DRIVER_GALLERY_APPROVED='true';
(globalThis as any).easygasDb=Promise.resolve(f.db);(globalThis as any).easygasLocalVersion=localSchemaRevision;
const evidence='docs/ios-driver-journey/evidence';await mkdir(evidence,{recursive:true});
const requests:any[]=[];let failUpload=false;
async function state(){return {order:await f.snapshot(p.o.id),load:await one(f.db,'SELECT * FROM bulk_lpg_loads WHERE id=$1',[load.id]),requests};}
createServer(async(req,res)=>{try{
 const url=new URL(req.url||'/',process.env.APP_URL);res.setHeader('Cache-Control','no-store');
 if(url.pathname==='/qa/session'){const user=(await f.call('driver','me')).user;res.setHeader('Content-Type','application/json');res.end(JSON.stringify({user,token:f.actors.driver.token}));return;}
 if(url.pathname==='/qa/state'){res.setHeader('Content-Type','application/json');res.end(JSON.stringify(await state()));return;}
 if(url.pathname==='/qa/fail-upload'){failUpload=true;res.end('{}');return;}
 if(url.pathname==='/qa/evidence'){await writeFile(evidence+'/server-readback.json',JSON.stringify(await state(),null,2));res.end('{}');return;}
 if(!url.pathname.startsWith('/api/')){res.statusCode=404;res.end();return;}
 const chunks:Buffer[]=[];for await(const chunk of req){chunks.push(Buffer.from(chunk));if(Buffer.concat(chunks).length>9*1024*1024)throw Error('Upload too large');}
 const body=Buffer.concat(chunks);const headers=new Headers();for(const[k,v]of Object.entries(req.headers))if(v)headers.set(k,Array.isArray(v)?v.join(','):v);
 const request=new NextRequest(url,{method:req.method,headers,...(body.length?{body}:{}),duplex:'half'} as any);
 const action=decodeURIComponent(url.pathname.slice(5));let response:Response;
 if(action==='media'&&failUpload){failUpload=false;response=Response.json({error:'Synthetic first upload unavailable'},{status:503});}
 else response=action==='media'?await media(request):await(req.method==='POST'?POST:GET)(request,{params:Promise.resolve({action})});
 const bytes=Buffer.from(await response.arrayBuffer());requests.push({action,status:response.status,at:new Date().toISOString(),...(req.method==='POST'&&action!=='media'?{input:JSON.parse(body.toString()||'{}')}:{}),...(response.status>=400?{error:bytes.toString()}: {})});
 res.statusCode=response.status;response.headers.forEach((v,k)=>res.setHeader(k,v));res.end(bytes);
}catch(e:any){res.statusCode=500;res.end(JSON.stringify({error:e.message}));}}).listen(3166,'127.0.0.1',()=>console.log('Disposable iOS driver API ready on3166; '+p.o.reference));
