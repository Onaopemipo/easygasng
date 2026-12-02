// Task-owned disposable local database only.
import next from 'next';import {createServer} from 'node:http';import {readFile} from 'node:fs/promises';
if(process.env.DATABASE_URL||process.env.NODE_ENV==='production')throw Error('Local fixture only');
const qa=JSON.parse(await readFile('.data/admin-order-modal-qa.json','utf8'));
process.env.EASYGAS_DATA_DIR=qa.db;process.env.EASYGAS_CLIENT_DEMO='true';process.env.EASYGAS_ORDER_PREVIEW='true';process.env.EASYGAS_BACKGROUND_JOBS='false';
const app=next({dev:true,webpack:true,hostname:'127.0.0.1',port:3191,dir:'apps/web',conf:{distDir:'.next-address-pin',serverExternalPackages:['@electric-sql/pglite','pg']}});await app.prepare();createServer(app.getRequestHandler()).listen(3191,'127.0.0.1',()=>console.log('Synthetic address checkout preview ready:3191'));
