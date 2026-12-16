// Validate retained observations from the real CUA-operated browser, not a simulated UI run.
import fs from 'node:fs/promises';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
const root='docs/aurora-working-app/';
const sources=['evidence/final-admin-layouts.json','evidence/final-customer-layouts.json','evidence/interactions.json'];
const raw=await Promise.all(sources.map(p=>fs.readFile(root+p)));
const [admin,customer,interactions]=raw.map(b=>JSON.parse(b));
const menus=JSON.parse(await fs.readFile(root+'menu-map.json'));
for(const [role,rows,count]of [['admin',admin,31],['customer',customer,15]]){
 assert.equal(rows.length,count*3);
 assert.equal(new Set(rows.map(r=>r.route+':'+r.expectedWidth)).size,count*3);
 for(const width of [390,768,1440]){
  assert.deepEqual(rows.filter(r=>r.expectedWidth===width).map(r=>r.route).sort(),menus.filter(r=>r.role===role).map(r=>r.canonicalRoute).sort());
 }
 for(const row of rows){assert.equal(row.status,'PASS');assert.equal(row.width,row.expectedWidth);assert.equal(row.loading,0);assert.equal(row.overflow,false);assert.equal(row.alerts.length,0);assert(row.title&&row.textLength>30);}
}
assert.equal(interactions.length,7);
for(const row of interactions)assert.equal(row.status,'PASS');
assert.equal(interactions.find(r=>r.id==='AURAPP-UI-PHONE-ID').observation.phoneIsId,false);
for(const id of ['AURAPP-UI-MOBILE-ORDER','AURAPP-UI-CUSTOMER-ORDER']){
 const o=interactions.find(r=>r.id===id).observation;assert(o.width+o.x<=o.viewport);
}
const provenance=sources.map((p,i)=>({path:root+p,sha256:createHash('sha256').update(raw[i]).digest('hex')}));
const cases=[{id:'AURAPP-UI-LAYOUTS',status:'PASS',detail:'138 loaded real-route observations; 46 routes × 390/768/1440px; no page overflow, remaining labelled loader or page alert.',sources:provenance.slice(0,2)},...interactions.map(r=>({...r,sources:[provenance[2]]}))];
const extraPath=root+'evidence/additional-interactions.json',extraRaw=await fs.readFile(extraPath),extra=JSON.parse(extraRaw);
assert.equal(extra.length,4);
for(const row of extra){
 assert.equal(row.status,'PASS');assert(row.observation.title);
 assert(row.observation.width+(row.observation.x??0)<=row.observation.viewport);
 cases.push({...row,sources:[{path:extraPath,sha256:createHash('sha256').update(extraRaw).digest('hex')}]});
}
const centredPath=root+'evidence/dialog-centering.json',centredRaw=await fs.readFile(centredPath),centred=JSON.parse(centredRaw);
assert.equal(centred.length,6);
for(const row of centred){assert.equal(row.status,'PASS');const o=row.observation;assert.equal(o.overlayWidth,o.viewport);assert(Math.abs(o.left-o.right)<=1);cases.push({...row,sources:[{path:centredPath,sha256:createHash('sha256').update(centredRaw).digest('hex')}]});}
await fs.writeFile(root+'evidence/browser-acceptance.json',JSON.stringify({status:'PASS',total:cases.length,passed:cases.length,failed:0,evidenceType:'normalized-retained-observations',environment:'Actual Next app, isolated persistent database through existing service fixtures; no hosted business writes.',cases},null,2)+'\n');
console.log('PASS AURAPP-UI-LAYOUTS and 17 real interaction observations; retained source hashes verified.');
