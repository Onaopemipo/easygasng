import test from 'node:test';import assert from 'node:assert/strict';import {successfulEvidenceIds} from './helpers/traceability-evidence';
test('SIMPLE29-EVIDENCE: only successful executed cases count; reject routes, file existence, failed/inconsistent JSON, missing IDs and failed Node logs',()=>{
 const good={status:'PASS',total:1,passed:1,failed:0,cases:[{id:'NEGATIVE',status:'PASS'}]};assert(successfulEvidenceIds(JSON.stringify(good),'run.json').has('NEGATIVE'));
 for(const bad of [{status:'PASS'}, {...good,failed:1},{...good,total:2},{...good,cases:[{id:'NEGATIVE',status:'FAIL'}]},{...good,cases:[{status:'PASS'}]}])assert.equal(successfulEvidenceIds(JSON.stringify(bad),'run.json').size,0);
 assert.equal(successfulEvidenceIds('✔ NEGATIVE: test\nℹ fail 1','run.txt').size,0);assert.equal(successfulEvidenceIds('/admin/settings exists','run.txt').size,0);assert(successfulEvidenceIds('✔ NEGATIVE descriptive test\nℹ fail 0','run.txt').has('NEGATIVE'));assert(!successfulEvidenceIds(JSON.stringify(good),'run.json').has('UNEXECUTED'));
});
test('SIMPLE29-EVIDENCE-SEAL: retained observations require original source bytes; forged hashes, missing artifacts and unsafe paths fail closed',async()=>{
 const {readFile}=await import('node:fs/promises');const report=JSON.parse(await readFile('docs/settings-simple-20261129/retained-acceptance-index.json','utf8'));assert(successfulEvidenceIds(JSON.stringify(report),'index.json').has('DAYASSIGN-BROWSER'));
 for(const source of [{path:'docs/missing-artifact.json',sha256:'0'.repeat(64)},{...report.cases[0].sources[0],sha256:'0'.repeat(64)},{path:'../private',sha256:'0'.repeat(64)}]){const bad=structuredClone(report);bad.cases[0].sources=[source];assert.equal(successfulEvidenceIds(JSON.stringify(bad),'index.json').size,0);}
});
