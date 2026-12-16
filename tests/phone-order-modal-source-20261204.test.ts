import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs/promises';
import{reviewedPhoneModalSourceHash}from'../scripts/lib/reviewed-phone-order-modal-20261204-source.mjs';
test('PHONE04-SOURCE: exact predecessor and new sources are sealed; unknown and tampered CSS fail closed',async()=>{
 const m=JSON.parse(await fs.readFile('docs/phone-order-modal-20261204/source-changes.json','utf8'));
 assert.equal(Object.keys(m.sourceFiles).length,1);assert.equal(Object.keys(m.newFiles).length,2);
 for(const[f,e]of Object.entries(m.sourceFiles)as[string,any][])assert.equal(await reviewedPhoneModalSourceHash(f,e.before),e.after);
 await assert.rejects(reviewedPhoneModalSourceHash('apps/web/components/assisted-order.tsx','unknown'),/unknown phone modal/);
 const file='apps/web/components/assisted-order.css',saved=await fs.readFile(file);
 try{await fs.appendFile(file,'\n/* unreviewed */\n');await assert.rejects(reviewedPhoneModalSourceHash(file,null),/(?:unreviewed phone modal|unreviewed global colour (?:source|addition))/)}finally{await fs.writeFile(file,saved)}
});
