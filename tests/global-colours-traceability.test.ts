import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,existsSync} from 'node:fs';
test('COL16-RTM: all 25 approved IDs and gates retain source, authority, security, executed evidence and honest coverage',()=>{
 const m=JSON.parse(readFileSync('docs/traceability/global-colours-20261216-rtm.json','utf8'));
 assert.deepEqual(m.requirements.map((r:any)=>r.id),Array.from({length:25},(_,i)=>'COL16-'+String(i+1).padStart(2,'0')));
 assert.equal(m.gates.length,25);assert.equal(m.coverage.denominator,25);assert.equal(m.coverage.excluded,0);assert.match(m.releaseDecision,/NO-GO/);
 for(const r of m.requirements){for(const key of ['requirement','priority','scope','route','dataSource','securityControl','status','reason','testResult','outstandingWork','uiReference'])assert.ok(r[key],r.id+': '+key);
  assert.ok(m.gates.some((g:any)=>g.id===r.acceptanceGate&&g.status===r.status),r.id+' matching acceptance gate');
  for(const key of ['implementationFiles','testFiles','evidence']){assert.ok(r[key].length,r.id+' '+key);for(const p of r[key])assert.ok(existsSync(p),r.id+' missing '+p);}
 }
 assert.equal(m.coverage.verified,m.requirements.filter((r:any)=>r.status==='VERIFIED_COMPLETE').length);
 assert.equal(m.coverage.partial,m.requirements.filter((r:any)=>r.status==='PARTIAL').length);
 assert.equal(m.coverage.gates.passed,m.gates.filter((g:any)=>g.status==='VERIFIED_COMPLETE').length);
});
