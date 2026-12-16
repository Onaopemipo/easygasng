// Isolated local QA only. Never reads hosting secrets or connects to hosted data.
import assert from 'node:assert/strict';import fs from 'node:fs/promises';
import {createDatabase,migrate,one} from '../apps/web/lib/db';
import {fixture as orders} from '../tests/helpers/order-tracking-fixture';
import {fixture as services,begin} from '../tests/helpers/service-fixture';
const url=new URL(process.env.DATABASE_URL??'');assert.equal(url.hostname,'127.0.0.1');assert.equal(url.port,'17899');assert.equal(url.pathname,'/easygas_test_colour_browser');process.env.EASYGAS_BACKGROUND_JOBS='false';
const db=await createDatabase();try{await migrate(db);const order=await orders(db);await order.make();await order.make();const service=await services(db);await begin(service);
 const accounts:any[]=[];for(const[role,actor]of Object.entries(order.actors)){const row=await one(db,'SELECT id,email,role FROM users WHERE id=$1',[(actor as any).id]);accounts.push({...row,key:role,password:'Tracking-fixture-only-123!'});}
 const technician=await one(db,'SELECT id,email,role FROM users WHERE id=$1',[service.actors.technician.id]);accounts.push({...technician,key:'technician',password:'Services-fixture-only-123!'});
 await fs.mkdir('.data/design-system',{recursive:true});await fs.writeFile('.data/design-system/browser-accounts.json',JSON.stringify(accounts),{mode:0o600});console.log('Seven canonical roles prepared in the named disposable local browser database; all identities and business records are synthetic.');
}finally{await db.close();}
