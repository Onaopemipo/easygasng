// Disposable synthetic UI acceptance only. No hosted database or credentials.
import next from 'next';
import {createServer} from 'node:http';
import {readFile} from 'node:fs/promises';
if(process.env.DATABASE_URL || process.env.NODE_ENV==='production')throw Error('Local fixture only');
const qa=JSON.parse(await readFile('.data/admin-order-modal-qa.json','utf8'));
process.env.EASYGAS_DATA_DIR=qa.db;
process.env.EASYGAS_CLIENT_DEMO='true';
process.env.EASYGAS_ORDER_PREVIEW='true';
process.env.EASYGAS_BACKGROUND_JOBS='false';
const app=next({dev:true,webpack:true,hostname:'127.0.0.1',port:3186,dir:'apps/web',conf:{distDir:'.next-saas-polish',serverExternalPackages:['@electric-sql/pglite','pg']}});
await app.prepare();if(process.env.DATABASE_URL)throw Error('Local fixture only');
const server=createServer(app.getRequestHandler());server.listen(3186,'127.0.0.1',()=>console.log('Synthetic SaaS polish preview ready at http://127.0.0.1:3186'));
