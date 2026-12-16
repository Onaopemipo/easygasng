import{reviewedAppAuditSourceHash}from'../scripts/lib/reviewed-app-ux-audit-20261204-source.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import {reviewedInventoryCompactSourceHash} from '../scripts/lib/reviewed-inventory-compact-20261203-source.mjs';
test('INV03-SOURCE: reviewed client-only changes retain committed predecessors and reject unknown hashes and altered styles',async()=>{
 const m=JSON.parse(await fs.readFile('docs/inventory-compact-20261203/source-changes.json','utf8'));
 assert.deepEqual(Object.keys(m.sourceFiles).sort(),['apps/web/components/business-centre.tsx','apps/web/components/inventory-workspace.tsx','apps/web/components/vehicle-manifest-panel.tsx','apps/web/components/workflows.tsx']);
 for(const[f,e]of Object.entries(m.sourceFiles)as[string,any][])assert.equal(await reviewedInventoryCompactSourceHash(f,e.before),await reviewedAppAuditSourceHash(f,e.after));
 await assert.rejects(reviewedInventoryCompactSourceHash('apps/web/components/inventory-workspace.tsx','unreviewed'),/unknown.*historical/);
 const f='apps/web/app/inventory-compact.css',original=await fs.readFile(f);
 try{await fs.appendFile(f,'\n.unreviewed {display:none}');await assert.rejects(reviewedInventoryCompactSourceHash(f,null),/unreviewed (compact inventory|global colour source)/)}finally{await fs.writeFile(f,original)}
});
