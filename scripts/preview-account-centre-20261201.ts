/** Disposable loopback visual QA only; never deploy or connect a real database. */
import 'next/dist/server/node-environment.js';
import next from 'next';import{createServer}from'node:http';
import{createDatabase,migrate,localSchemaRevision}from'../apps/web/lib/db';
if(process.env.DATABASE_URL||process.env.NODE_ENV==='production')throw Error('Loopback fixture only');
const db=await createDatabase('memory://');await migrate(db);(globalThis as any).easygasDb=Promise.resolve(db);(globalThis as any).easygasLocalVersion=localSchemaRevision;
process.env.APP_URL='http://127.0.0.1:3200';process.env.EASYGAS_CLIENT_DEMO='true';process.env.EASYGAS_BACKGROUND_JOBS='false';delete process.env.EASYGAS_EMAIL_ENABLED;delete process.env.EASYGAS_WHATSAPP_ENABLED;
let mode='normal',resume=()=>{},pending=Promise.resolve();const app=next({dev:true,webpack:true,hostname:'127.0.0.1',port:3200,dir:'apps/web',conf:{distDir:'.next-account-centre-qa',serverExternalPackages:['@electric-sql/pglite','pg']}});await app.prepare();
createServer(async(req,res)=>{const u=new URL(req.url||'/',process.env.APP_URL);if(u.pathname.startsWith('/qa/')){if(u.pathname==='/qa/hold'){resume();mode='hold';pending=new Promise<void>(r=>resume=r);}if(u.pathname==='/qa/release'){mode='normal';resume();}if(u.pathname==='/qa/unavailable'){mode='error';resume();}res.setHeader('content-type','application/json');res.end(JSON.stringify({mode}));return;}if(u.pathname==='/api/me'){if(mode==='hold')await pending;if(mode==='error'){res.statusCode=503;res.setHeader('content-type','application/json');res.end(JSON.stringify({error:'Synthetic offline session check',code:'UNAVAILABLE'}));return;}}return app.getRequestHandler()(req,res);}).listen(3200,'127.0.0.1',()=>console.log('Account centring QA ready3200'));
