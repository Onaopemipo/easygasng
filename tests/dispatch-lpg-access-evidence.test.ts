import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
const root='docs/dispatch-lpg-access/evidence/';
const json=async(p:string)=>JSON.parse(await fs.readFile(root+p,'utf8'));
test('LPGACCESS-RELEASE: isolated demo source and actual Service Manager trip/order/custody guidance plus authorised owner form are verified without physical writes',async()=>{
 const release=await json('release-source.json');assert.equal(release.status,'PASS');assert.equal(release.uploadedSourceFilesVerified,484);assert.equal(release.changedFiles.length,4);assert.equal(release.sourceMismatchCount,0);assert.equal(release.stableDeployment,release.candidateDeployment);assert.equal(release.stableReadyState,'READY');assert.equal(release.stableAliasMatches,true);assert.equal(release.databaseChanges,false);assert.equal(release.environmentChanges,false);assert.equal(release.nativeBuild,false);
 for(const mode of ['candidate','stable']){const r=await json(mode+'-hosted.json');assert.equal(r.status,'PASS');assert.equal(r.businessWrites,0);assert.equal(r.ownSessionsRevoked,true);assert.equal(r.checks.length,5);assert(r.checks.every((c:any)=>c.status==='PASS'));assert(r.checks.some((c:any)=>c.id==='LPGACCESS-H-MANAGER'));}
 const browser=await json('browser-result.json');assert.equal(browser.status,'PASS');assert.equal(browser.businessWrites,0);assert.equal(browser.ownSessionsSignedOut,true);
 for(const view of ['manager-trip','manager-order','manager-custody']){assert.match(await fs.readFile(root+'live-'+view+'.txt','utf8'),/Service Manager: LPG records are view only/);}
 assert.match(await fs.readFile(root+'live-manager-trip.txt','utf8'),/Open order.*EG-2026-75ADFA5D/);
 assert.match(await fs.readFile(root+'live-owner-calibration.txt','utf8'),/New calibration evidence reference/);
 const jpg=await fs.readFile(root+'live-manager-trip.jpg');assert.equal(jpg.subarray(0,3).toString('hex'),'ffd8ff');assert(jpg.length>1000);
});
