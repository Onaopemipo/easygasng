// Disposable loopback-only positive UI acceptance; no hosted database or provider money.
import 'next/dist/server/node-environment.js';
import next from 'next';import {createServer} from 'node:http';import {writeFile} from 'node:fs/promises';import {phonePaymentFixture} from '../tests/helpers/phone-order-payment-fixture';import {hashPassword} from '../apps/web/lib/auth';
if(process.env.DATABASE_URL||process.env.NODE_ENV==='production')throw Error('Disposable local preview only');
const f=await phonePaymentFixture(),password='Synthetic-phone-ui-only-123!';process.env.APP_URL='http://127.0.0.1:3153';
const p=await f.makePhone(true);
for(const [role,a]of Object.entries(f.actors))await f.db.query('UPDATE users SET email=$1,password_hash=$2,verified=true WHERE id=$3',[role+'@phone-ui.example.test',hashPassword(password),a.id]);
(globalThis as any).easygasDb=Promise.resolve(f.db);(globalThis as any).easygasLocalVersion=83;
process.env.EASYGAS_BACKGROUND_JOBS='false';process.env.EASYGAS_CLIENT_DEMO='true';delete process.env.EASYGAS_EMAIL_ENABLED;delete process.env.EASYGAS_WHATSAPP_ENABLED;
const app=next({dev:true,hostname:'127.0.0.1',port:3153,dir:process.env.EASYGAS_PHONE_PREVIEW_DIR??'apps/web',conf:{distDir:'.next-phone-order',serverExternalPackages:['@electric-sql/pglite','pg']}});await app.prepare();
await writeFile('.data/phone-order-payments/ui.json',JSON.stringify({password,owner:'owner@phone-ui.example.test',url:new URL(p.o.paymentLink.url).toString(),orderId:p.o.id,reference:p.o.reference}),{mode:0o600});
createServer(app.getRequestHandler()).listen(3153,'127.0.0.1',()=>console.log('Disposable phone-order preview ready on3153'));
