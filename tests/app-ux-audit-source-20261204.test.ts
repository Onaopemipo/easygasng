import{reviewedTableDetailsSourceHash}from'../scripts/lib/reviewed-table-details-20261204-source.mjs';
import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs/promises';
import{reviewedAppAuditSourceHash}from'../scripts/lib/reviewed-app-ux-audit-20261204-source.mjs';
test('AUD04-SOURCE: exact reviewed predecessor/current source resolves; unknown baseline, altered manifest and modified stylesheet fail closed',async()=>{
 const manifest='docs/app-ux-audit-20261204/source-changes.json',raw=await fs.readFile(manifest),m=JSON.parse(raw.toString());
 assert.equal(Object.keys(m.sourceFiles).length,30);assert.equal(Object.keys(m.newFiles).length,1);
 for(const[f,e]of Object.entries(m.sourceFiles)as[string,any][])assert.equal(await reviewedAppAuditSourceHash(f,e.before),await reviewedTableDetailsSourceHash(f,e.after));
 await assert.rejects(reviewedAppAuditSourceHash('apps/web/components/workflows.tsx','unknown'),/unknown app audit historical baseline/);
 const file='apps/web/app/form-polish.css',saved=await fs.readFile(file);
 try{await fs.appendFile(file,'\n/* unreviewed change */');await assert.rejects(reviewedAppAuditSourceHash(file,null),/(?:unreviewed app audit source|unreviewed global colour (?:source|addition))/)}finally{await fs.writeFile(file,saved)}
 try{await fs.appendFile(manifest,'\n');await assert.rejects(reviewedAppAuditSourceHash(file,null),/manifest cannot be altered/)}finally{await fs.writeFile(manifest,raw)}
 assert.equal(await reviewedAppAuditSourceHash(file,null),m.newFiles[file]);
});
