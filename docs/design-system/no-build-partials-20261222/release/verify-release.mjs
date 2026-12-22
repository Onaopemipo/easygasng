// Read-only release-evidence verifier. No build, deployment or business action.
import fs from 'node:fs';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {gunzipSync} from 'node:zlib';
import {execFileSync} from 'node:child_process';
const phase='docs/design-system/no-build-partials-20261222';
const base='5e02bf47260c2a33cd7d503daa7aa2c1d75ae7ff';
const read=p=>JSON.parse(fs.readFileSync(p,'utf8'));
const hash=b=>createHash('sha256').update(b).digest('hex');
const plan=read(`${phase}/plan.json`),source=plan.acceptedSourceCommit;assert.match(source??'',/^[0-9a-f]{40}$/);assert(Number.isInteger(plan.ciRun));
const ci=read(`${phase}/release/ci-${plan.ciRun}.json`);
assert.equal(ci.sourceCommit,source);assert.equal(ci.status,'PASS');
assert.equal(ci.totals.tests,1806);assert.equal(ci.totals.passed,1806);
for(const key of ['failed','skipped','cancelled'])assert.equal(ci.totals[key],0);
assert.equal(ci.allJobs,17);assert.equal(ci.jobs.length,17);
assert.deepEqual(new Set(ci.jobs.map(j=>j.name)),new Set(['native',...Array.from({length:16},(_,i)=>`web (${i+1}/16)`)]));
assert.equal(ci.mobileExportSkipped,true);assert.equal(ci.newMobileBuildOrExport,false);
const rawTotals={tests:0,passed:0,failed:0,skipped:0,cancelled:0};
for(const j of ci.jobs){
 assert.equal(j.conclusion,'success');assert.equal(j.counts.tests,j.counts.passed);
 const zipped=fs.readFileSync(j.log),raw=gunzipSync(zipped);assert.equal(hash(zipped),j.compressedSha256);assert.equal(hash(raw),j.rawSha256);
 const clean=raw.toString('utf8').replace(/\x1b\[[0-9;]*m/g,'');
 for(const key of Object.keys(rawTotals)){
  const label=({passed:'pass',failed:'fail'})[key]??key;
  const values=Array.from(clean.matchAll(new RegExp('(?:#|ℹ) '+label+' (\\d+)\\s*$','gm')));
  assert(values.length,j.name+' missing raw count '+key);const count=Number(values.at(-1)[1]);assert.equal(count,j.counts[key],j.name+' raw '+key);
  if(j.name!=='native')rawTotals[key]+=count;
  if(['failed','skipped','cancelled'].includes(key))assert.equal(count,0);
 }
 if(j.name==='native')assert.equal(j.counts.tests,4);
}
assert.deepEqual(rawTotals,ci.totals);
const deployed=read(`${phase}/release/deployed-source.json`),stable=read(`${phase}/release/stable-deployment.json`),guard=read(`${phase}/release/promotion-guard.json`);
for(const r of [deployed,stable,guard]){assert.equal(r.status,'PASS');assert.equal(r.sourceCommit,source);}
assert.equal(deployed.verifiedFiles,579);assert.equal(deployed.files.length,579);assert.equal(deployed.deployment,stable.deployment);assert.equal(stable.readyState,'READY');assert.equal(guard.readyCandidate,stable.deployment);assert.equal(guard.previousStable,'dpl_C8Rku2mASULR3YQxdxrnRDjgrvVi');
for(const f of deployed.files){assert.equal(hash(fs.readFileSync(f.path)),f.sha256,f.path);assert.equal(hash(execFileSync('git',['show',source+':'+f.path],{maxBuffer:2**25})),f.sha256,f.path+' committed source');}
for(const mode of ['candidate','stable']){const r=read(`${phase}/release/${mode}-hosted.json`);assert.equal(r.sourceCommit,source);assert.equal(r.status,'PASS');assert.equal(r.total,4);assert.equal(r.passed,4);assert.equal(r.failed,0);assert.equal(r.businessWrites,0);assert.equal(r.newMobileBuildOrExport,false);}
const matrixPath='docs/traceability/global-colours-20261216-rtm.json',m=read(matrixPath),old=JSON.parse(execFileSync('git',['show',base+':'+matrixPath],{encoding:'utf8',maxBuffer:2**24}));
const ids=read(`${phase}/plan.json`).approvedRequirements;assert.equal(ids.length,7);assert.equal(m.gates.length,25);assert.deepEqual(m.coverage,old.coverage);assert.deepEqual(m.requirements.map(r=>r.id),old.requirements.map(r=>r.id));assert.match(m.releaseDecision,/NO-GO/);
for(let i=0;i<25;i++){const r=m.requirements[i],g=m.gates[i];assert.equal(g.id,r.acceptanceGate);assert.equal(g.status,r.status);for(const p of r.evidence)assert(fs.existsSync(p),r.id+' missing '+p);if(ids.includes(r.id))assert.equal(r.status,'PARTIAL');else{assert.deepEqual(r,old.requirements[i]);assert.deepEqual(g,old.gates[i]);}}
const native=read(`${phase}/evidence/native-model-contrast.json`);assert.equal(native.status,'PARTIAL');assert.equal(native.failingModelPairs.length,2);assert.equal(native.mobileSourceChanged,false);assert.equal(native.requiresNativeRemedyAndInstalledVerification,true);
const device=read(`${phase}/evidence/device-provenance.json`);assert.equal(device.android.creditedUiCases,0);assert.equal(device.ios.creditedNewUiCases,0);assert.equal(device.android.stopped,true);assert.equal(device.ios.deviceLeftShutdown,true);
for(const [file,count]of [['final-source-tests',60],['traceability',3]]){const r=read(`${phase}/evidence/${file}.json`);assert.equal(r.status,'PASS');assert.equal(r.total,count);assert.equal(r.passed,count);assert.equal(r.failed,0);}
const ui=read(`${phase}/evidence/live-browser.json`);assert.equal(ui.sourceCommit,source);assert.equal(ui.status,'PASS');assert(ui.total>=4);assert.equal(ui.total,ui.passed);assert.equal(ui.failed,0);assert.equal(ui.newMobileBuildOrExport,false);assert.equal(ui.cleanup.signedOut,true);assert.equal(ui.cleanup.themeRestored,true);assert.equal(ui.cleanup.viewportReset,true);assert.equal(ui.consoleErrors.length,0);
assert.equal(execFileSync('git',['diff','--name-only',source,'--','apps','packages','database','scripts','tests','.github'],{encoding:'utf8'}).trim(),'','Application/CI inputs changed after green source');
console.log(JSON.stringify({status:'PASS',sourceCommit:source,webTests:1806,ciJobs:17,uploadedSourceFiles:579,originalRequirements:25,verified:18,partial:7,excluded:0,newMobileBuildOrExport:false,operationalProductionDecision:'NO-GO unchanged'}));
