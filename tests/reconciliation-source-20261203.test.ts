import{reviewedTableDetailsSourceHash}from'../scripts/lib/reviewed-table-details-20261204-source.mjs';
import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs/promises';
import{reviewedReconciliationSourceHash}from'../scripts/lib/reviewed-reconciliation-actions-20261203-source.mjs';
test('REC03-SOURCE: reviewed predecessor bytes, exact new modules and unknown/tampered inputs fail closed',async()=>{
 const m=JSON.parse(await fs.readFile('docs/reconciliation-actions-20261203/source-changes.json','utf8'));
 assert.equal(Object.keys(m.sourceFiles).length,7);assert.equal(Object.keys(m.newFiles).length,2);
 assert(!Object.keys(m.sourceFiles).some(f=>f.startsWith('apps/mobile/')));
 for(const[f,e]of Object.entries(m.sourceFiles)as[string,any][])assert.equal(await reviewedReconciliationSourceHash(f,e.before),await reviewedTableDetailsSourceHash(f,e.after));
 await assert.rejects(reviewedReconciliationSourceHash('apps/web/lib/financial-documents.ts','unknown'),/unknown reconciliation/);
 const file='apps/web/lib/invoice-sources.ts',saved=await fs.readFile(file);
 try{await fs.appendFile(file,'\n// Unreviewed change\n');await assert.rejects(reviewedReconciliationSourceHash(file,null),/(?:unreviewed reconciliation|unreviewed global colour (?:source|addition))/)}finally{await fs.writeFile(file,saved)}
});
