import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import {successfulEvidenceIds} from '../tests/helpers/traceability-evidence';
const m=JSON.parse(await fs.readFile('docs/traceability/inventory-compact-20261203-rtm.json','utf8'));
assert.deepEqual(m.requirements.map((r:any)=>r.id),[1,2,3,4,5].map(i=>'INV03-0'+i));
assert.equal(m.coverage.requirementsDenominator,5);assert.equal(m.coverage.gateDenominator,5);assert.equal(m.coverage.excluded,0);
assert.match(m.productionDecision,/NO-GO/);assert.match(m.productionDecision,/native\/provider\/import\/retention/);
for(const r of m.requirements){
 for(const k of ['requirement','priority','scope','uiReference','dataSource','securityControl','testResult','reason','outstandingWork'])assert(r[k],r.id+' '+k);
 assert(m.gates.some((g:any)=>g.id===r.acceptanceGate));
 for(const k of ['implementationFiles','testFiles','evidence'])for(const f of r[k])await fs.access(f);
 if(r.status==='VERIFIED_COMPLETE'){
  const evidence=new Set<string>();for(const f of r.evidence)for(const id of successfulEvidenceIds(await fs.readFile(f,'utf8'),f))evidence.add(id);
  for(const id of r.testIds)assert(evidence.has(id),r.id+' missing executed evidence for '+id);
  if(r.priority==='P0')assert(r.negativeTests.length>0);
  assert.equal(m.gates.find((g:any)=>g.id===r.acceptanceGate).status,'PASS');
 }
}
assert.equal(m.coverage.verified,m.requirements.filter((r:any)=>r.status==='VERIFIED_COMPLETE').length);
assert.equal(m.coverage.passedGates,m.gates.filter((g:any)=>g.status==='PASS').length);
console.log('INV03-TRACE: PASS; five requirements/gates retained, zero exclusions, executed evidence and predecessor holds preserved');
