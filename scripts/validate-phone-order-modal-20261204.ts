import {readFile,stat}from'node:fs/promises';import assert from'node:assert/strict';
const m=JSON.parse(await readFile('docs/traceability/phone-order-modal-20261204-rtm.json','utf8'));
assert.equal(m.requirements.length,4);assert.equal(m.gates.length,4);assert.equal(new Set(m.requirements.map((r:any)=>r.id)).size,4);assert.match(m.productionDecision,/NO-GO/);
for(const r of m.requirements){assert(r.dataSource&&r.securityControl&&r.outstandingWork&&r.reason);assert(r.implementationFiles.length&&r.testFiles.length);for(const p of [...r.implementationFiles,...r.testFiles,...r.evidence])assert((await stat(p)).isFile(),p);if(r.status==='VERIFIED_COMPLETE'){assert(r.evidence.length);assert(m.gates.some((g:any)=>g.id===r.acceptanceGate&&g.status==='VERIFIED_COMPLETE'));}}
assert.equal(m.coverage.requirementsDenominator,4);assert.equal(m.coverage.gateDenominator,4);assert.equal(m.coverage.excluded,0);
console.log('PHONE04 traceability PASS: all four requirements/gates retained; evidence paths and prior NO-GO checked');
