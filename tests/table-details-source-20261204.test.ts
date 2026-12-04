import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import {reviewedTableDetailsSourceHash} from '../scripts/lib/reviewed-table-details-20261204-source.mjs';
test('TBL04-SOURCE: exact reviewed UI-only continuation retains committed predecessors and fails closed on unknown hashes, altered sources and forged manifests',async()=>{
 const path='docs/table-details-20261204/source-changes.json',bytes=await fs.readFile(path),m=JSON.parse(bytes.toString());
 assert.equal(Object.keys(m.sourceFiles).length,28);assert.equal(Object.keys(m.newFiles).length,3);
 assert(Object.keys(m.sourceFiles).every(f=>f.startsWith('apps/web/components/')||f==='apps/web/app/layout.tsx'));
 for(const[f,e]of Object.entries(m.sourceFiles)as[string,any][])assert.equal(await reviewedTableDetailsSourceHash(f,e.before),e.after);
 for(const[f,h]of Object.entries(m.newFiles))assert.equal(await reviewedTableDetailsSourceHash(f,null),h);
 await assert.rejects(reviewedTableDetailsSourceHash('apps/web/components/admin.tsx','unknown'),/unknown table details historical/);
 const file='apps/web/app/record-details.css',original=await fs.readFile(file);
 try{await fs.appendFile(file,'\n.unreviewed{display:none}');await assert.rejects(reviewedTableDetailsSourceHash(file,null),/unreviewed table details source/)}finally{await fs.writeFile(file,original)}
 try{await fs.appendFile(path,'\n');await assert.rejects(reviewedTableDetailsSourceHash(file,null),/manifest cannot be altered/)}finally{await fs.writeFile(path,bytes)}
 assert.equal(await reviewedTableDetailsSourceHash('unrelated-file','untouched'),'untouched');
});
