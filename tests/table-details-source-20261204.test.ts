import {reviewedTablePortalSourceHash} from '../scripts/lib/reviewed-table-portal-fix-20261204-source.mjs';
import test from 'node:test';
import {reviewedAuroraSourceHash} from '../scripts/lib/reviewed-aurora-working-app-source.mjs';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import {reviewedTableDetailsSourceHash} from '../scripts/lib/reviewed-table-details-20261204-source.mjs';
test('TBL04-SOURCE: exact reviewed UI-only continuation retains committed predecessors and fails closed on unknown hashes, altered sources and forged manifests',async()=>{
 const path='docs/table-details-20261204/source-changes.json',bytes=await fs.readFile(path),m=JSON.parse(bytes.toString());
 assert.equal(Object.keys(m.sourceFiles).length,28);assert.equal(Object.keys(m.newFiles).length,3);
 assert(Object.keys(m.sourceFiles).every(f=>f.startsWith('apps/web/components/')||f==='apps/web/app/layout.tsx'));
 for(const[f,e]of Object.entries(m.sourceFiles)as[string,any][])assert.equal(await reviewedTableDetailsSourceHash(f,e.before),await reviewedAuroraSourceHash(f,e.after));
 for(const[f,h]of Object.entries(m.newFiles))assert.equal(await reviewedTableDetailsSourceHash(f,null),await reviewedTablePortalSourceHash(f,h));
 await assert.rejects(reviewedTableDetailsSourceHash('apps/web/components/admin.tsx','unknown'),/unknown table details historical/);
 const file='apps/web/app/record-details.css',original=await fs.readFile(file);
 try{await fs.appendFile(file,'\n.unreviewed{display:none}');await assert.rejects(reviewedTableDetailsSourceHash(file,null),/unreviewed (table details source|global colour source)/)}finally{await fs.writeFile(file,original)}
 try{await fs.appendFile(path,'\n');await assert.rejects(reviewedTableDetailsSourceHash(file,null),/manifest cannot be altered/)}finally{await fs.writeFile(path,bytes)}
 assert.equal(await reviewedTableDetailsSourceHash('unrelated-file','untouched'),'untouched');
});

test('TBL04-PORTAL-SOURCE: dismissal fix retains the original table manifest and exact committed predecessor, rejects unknown and altered code',async()=>{const path='docs/table-details-20261204/portal-fix-source.json',raw=await fs.readFile(path),m=JSON.parse(raw.toString());assert.deepEqual(Object.keys(m.sourceFiles),['apps/web/components/record-table.tsx']);const f=Object.keys(m.sourceFiles)[0],e=m.sourceFiles[f],code=await fs.readFile(f);assert.equal(await reviewedTablePortalSourceHash(f,e.before),e.after);await assert.rejects(reviewedTablePortalSourceHash(f,'unknown'),/unknown table portal/);try{await fs.appendFile(f,'\n// unreviewed');await assert.rejects(reviewedTablePortalSourceHash(f,e.before),/(?:unreviewed table portal|unreviewed global colour (?:source|addition))/)}finally{await fs.writeFile(f,code)}try{await fs.appendFile(path,'\n');await assert.rejects(reviewedTablePortalSourceHash(f,e.before),/manifest cannot be altered/)}finally{await fs.writeFile(path,raw)}});
