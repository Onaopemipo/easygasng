import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import assert from 'node:assert/strict';
import {execFile} from 'node:child_process';
import {promisify} from 'node:util';
import {createHash} from 'node:crypto';
const exec=promisify(execFile),mode=process.argv[2],out='docs/design-system/retained-pages-contrast-20261220/release';
assert(['before','candidate','stable'].includes(mode));
const release=JSON.parse(await fs.readFile('.data/retained-pages-contrast-20261220/release.json','utf8'));
const base=mode==='candidate'?release.candidateUrl:release.stableUrl;assert(base);
async function get(route){
 if(mode!=='candidate'){const r=await fetch(base+route,{signal:AbortSignal.timeout(45000)});return{status:r.status,body:await r.text(),headers:r.headers};}
 const temp=await fs.mkdtemp(path.join(os.tmpdir(),'easygas-retained-pages-check-'));
 try{
  const file=path.join(temp,'response'),headers=path.join(temp,'headers');
  const r=await exec('/opt/homebrew/bin/vercel',['curl',route,'--deployment',base,'--scope','onaopemipos-projects','--','--silent','--show-error','--max-time','45','--output',file,'--dump-header',headers,'--write-out','%{http_code}'],{timeout:60000,maxBuffer:2**22});
  const raw=await fs.readFile(headers,'utf8');return{status:Number(r.stdout.trim().match(/(\d{3})$/)?.[1]),body:await fs.readFile(file,'utf8'),headers:{get:k=>raw.split(/\r?\n/).find(s=>s.toLowerCase().startsWith(k.toLowerCase()+':'))?.split(':').slice(1).join(':').trim()}};
 }finally{await fs.rm(temp,{recursive:true,force:true});}
}
const cases=[];let publicCatalogueHash;
try{
 const ready=await get('/api/status');assert.equal(ready.status,200);assert.deepEqual(JSON.parse(ready.body),{status:'ready',scope:'demo'});cases.push({id:'RC20-HOST-READY',status:'PASS'});
 const catalogue=await get('/api/catalogue?view=homepage');assert.equal(catalogue.status,200);assert(Array.isArray(JSON.parse(catalogue.body).products));publicCatalogueHash=createHash('sha256').update(catalogue.body).digest('hex');cases.push({id:'RC20-HOST-CATALOGUE',status:'PASS',detail:'Existing actual catalogue API remains available.'});
 for(const action of ['orders','inventory','finance.ledger?limit=1','fleet.summary']){const r=await get('/api/'+action);assert.equal(r.status,401,action+' must deny anonymous access');}cases.push({id:'RC20-HOST-AUTH-DENIAL',status:'PASS',endpoints:4});
 for(const route of ['/','/help','/products']){const r=await get(route);assert.equal(r.status,200);assert.match(r.body,/EasyGas/);assert.equal(r.headers.get('x-frame-options'),'DENY');assert.equal(r.headers.get('x-content-type-options'),'nosniff');}cases.push({id:'RC20-HOST-PAGES-SECURITY',status:'PASS',pages:3});
 await fs.writeFile(out+'/'+mode+'-hosted.json',JSON.stringify({status:'PASS',total:cases.length,passed:cases.length,failed:0,cases,sourceCommit:release.sourceCommit,mode,base,publicCatalogueHash,businessWrites:0,createdSessions:0,newMobileBuildOrExport:false},null,2)+'\n');console.log(JSON.stringify({mode,status:'PASS',passed:cases.length,businessWrites:0,createdSessions:0}));
}catch(error){await fs.writeFile(out+'/'+mode+'-hosted-rejected.json',JSON.stringify({status:'FAIL',cases,mode,error:error.message},null,2)+'\n');throw error;}
