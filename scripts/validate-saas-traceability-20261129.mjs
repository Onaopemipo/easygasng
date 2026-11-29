import fs from 'node:fs/promises';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
const prefix='docs/saas-polish-20261129/';
const read=async p=>JSON.parse(await fs.readFile(p,'utf8'));
const x=await read('docs/traceability/saas-polish-20261129-rtm.json');
assert.deepEqual(x.requirements.map(r=>r.id),Array.from({length:7},(_,i)=>'UX29-0'+(i+1)));
assert.equal(x.coverage.total,7);assert.equal(x.coverage.excluded,0);
assert.equal(x.requirements.filter(r=>r.status==='VERIFIED_COMPLETE').length,5);
assert.equal(x.requirements.filter(r=>r.status==='PARTIAL').length,2);
assert.equal(x.coverage.verified,5);assert.equal(x.coverage.partial,2);
assert.equal(x.verificationCoverage.applicable,7);assert.equal(x.verificationCoverage.verified,5);
assert.equal(x.implementationCoverage.applicable,7);assert.equal(x.implementationCoverage.mapped,7);
assert.equal(x.gateCoverage.applicable,7);assert.equal(x.gateCoverage.passed,5);
assert.equal(x.gates.filter(g=>g.status==='PASS').length,5);
const focused=await fs.readFile(prefix+'focused-acceptance.txt','utf8');
assert(focused.includes('tests 26')&&focused.includes('pass 26')&&focused.includes('fail 0')&&focused.includes('skipped 0'));
const working=await fs.readFile(prefix+'workspace-focused-acceptance.txt','utf8');assert(working.includes('pass 26')&&working.includes('fail 0'));
for(const r of x.requirements){
 for(const k of ['priority','scope','uiReference','route','dataSource','securityControl','reason','outstandingWork','testResult','acceptanceGate'])assert(r[k]?.length,r.id+' '+k);
 assert(x.gates.some(g=>g.id===r.acceptanceGate));
 for(const k of ['implementationFiles','testFiles','evidence']){assert(r[k].length);for(const p of r[k])await fs.access(p);}
 assert(r.negativeTests.length);for(const id of [...r.testIds,...r.negativeTests])assert(focused.includes('✔ '+id+':'),r.id+' executed '+id);
}
for(const p of ['browser/report.json','browser/workspace-audit.json','browser/public-customer-audit.json','browser/hosted-report.json','hosted-before.json','hosted-after.json','candidate-verification.json','workspace-preservation.json'])assert.equal((await read(prefix+p)).status,'PASS',p);
const hosted=await read(prefix+'hosted-after.json');assert.equal(hosted.sessionsRevoked,7);assert.equal(hosted.businessWrites,0);assert(hosted.businessSnapshotsMatch);
const browser=await read(prefix+'browser/hosted-report.json');assert(browser.sessionRevoked);assert.equal(browser.businessWrites,0);assert.equal(browser.checks.length,4);
const release=await read(prefix+'release.json');assert.equal(release.status,'READY');assert.equal(release.deploymentId,'dpl_2twcF6asesfzpwJWfpMkfanz3Gt3');assert.equal(release.sourceCommit,'f61ae30');assert.equal(release.uploadedFilesMatched,518);
const protectedSource=await read(prefix+'unchanged-authority.json');assert.equal(protectedSource.count,436);assert.equal(Object.keys(protectedSource.files).length,436);
for(const [p,expected]of Object.entries(protectedSource.files))assert.equal(createHash('sha256').update(await fs.readFile(p)).digest('hex'),expected,p);
const reviewed=await read(prefix+'reviewed-source-changes.json');for(const [p,expected]of Object.entries(reviewed.files)){const h=createHash('sha256').update(await fs.readFile(p)).digest('hex');assert(h===expected||h===reviewed.workspaceOverlays?.[p]?.mergedSha256,p);}
assert.equal(x.baselineFailures.count,38);assert.equal(x.auditCoverage.broadExploratoryTests.total,1333);assert.equal(x.auditCoverage.broadExploratoryTests.skipped,34);assert.equal(x.auditCoverage.nativeAcceptance.freshPhysicalVisual,'NOT_RUN');assert(x.productionDecision.includes('NO-GO'));
console.log('PASS UX29 phase matrix: 7/7 mapped, 5/7 verified, 5/7 gates, 2 partial, 0 excluded.');
console.log('PASS executed 26/26 focused and working-copy checks; browser/access/release evidence, 518 remote source matches and 436 unchanged authority/native paths.');
console.log('OPEN retained: 38 inherited regression failures, 34 skips, fresh physical-native acceptance and original production NO-GO.');
