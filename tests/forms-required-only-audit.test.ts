import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {reviewedRequiredFormsSourceHash} from '../scripts/lib/reviewed-required-forms-20261203-source.mjs';
const hash=(b:Buffer)=>createHash('sha256').update(b).digest('hex');
test('FORM03-AUDIT: every sealed baseline site has an explicit decision, no exclusions, canonical source chain fails closed',async()=>{
 const b=JSON.parse(await fs.readFile('docs/forms-required-only-20261203/baseline-inventory.json','utf8'));
 const bytes=await fs.readFile('docs/forms-required-only-20261203/decisions.json');
 assert.equal(hash(bytes),'03e1b00d53f104b7825ac25e088dbd5720c831bb6897e44565e57e996248de63');
 const d=JSON.parse(bytes.toString());
 assert.equal(b.total,414);assert.equal(d.total,414);
 assert.deepEqual(d.decisions.map((r:any)=>r.id),b.sites.map((r:any)=>r.id));
 assert(d.decisions.every((r:any)=>['KEEP_ESSENTIAL','CONDITIONAL_ESSENTIAL','REMOVE_EXTRA'].includes(r.disposition)&&r.reason.length>30));
 for(const r of d.decisions)for(const f of r.implementationFiles)await fs.access(f);
 const m=JSON.parse(await fs.readFile('docs/forms-required-only-20261203/source-changes.json','utf8'));
 for(const [f,e]of Object.entries(m.sourceFiles) as [string,any][])assert.equal(await reviewedRequiredFormsSourceHash(f,e.before),e.after);
 await assert.rejects(reviewedRequiredFormsSourceHash('apps/web/components/fleet-workspace.tsx','unreviewed'),/unknown.*historical/);
});
