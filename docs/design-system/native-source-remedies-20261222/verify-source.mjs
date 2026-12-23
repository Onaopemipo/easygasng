// Read-only evidence verification; never builds, exports, installs or deploys.
import fs from 'node:fs';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
import {gunzipSync} from 'node:zlib';
const phase='docs/design-system/native-source-remedies-20261222';
const read=f=>JSON.parse(fs.readFileSync(f,'utf8'));
const hash=b=>createHash('sha256').update(b).digest('hex');
const plan=read(`${phase}/plan.json`),source=plan.implementationCommit;
assert.match(source,/^[0-9a-f]{40}$/);assert.equal(plan.newMobileBuildOrExport,false);
const manifest=read(`${phase}/source-changes.json`);assert.equal(manifest.baseCommit,plan.baseCommit);assert.equal(Object.keys(manifest.files).length,7);
for(const[f,e]of Object.entries(manifest.files)){assert.equal(hash(fs.readFileSync(f)),e.after,f);assert.equal(hash(execFileSync('git',['show',source+':'+f],{maxBuffer:2**24})),e.after,f+' tested Git source');}
const changed=execFileSync('git',['diff','--name-only',plan.baseCommit,'--','apps','packages','database','.github'],{encoding:'utf8'}).trim().split('\n');assert.deepEqual(changed,['apps/mobile/MobileNextUI.tsx']);
assert.equal(execFileSync('git',['diff','--name-only',source,'--','apps','packages','database','scripts','tests','.github'],{encoding:'utf8'}).trim(),'');
const checks=read(`${phase}/evidence/source-checks.json`);assert.equal(checks.sourceCommit,source);assert.equal(checks.status,'PASS');assert.equal(checks.total,95);assert.equal(checks.passed,95);assert.equal(checks.cases.length,95);for(const k of ['failed','skipped','cancelled'])assert.equal(checks[k],0);assert.equal(hash(fs.readFileSync(checks.raw)),checks.rawSha256);
const pairs=read(`${phase}/evidence/contrast-models.json`);assert.equal(pairs.total,8);assert.equal(pairs.passed,8);assert.equal(pairs.installedDeviceVerified,false);for(const p of pairs.cases){assert.equal(p.status,'PASS');assert.equal(p.deviceVerified,false);assert(p.ratio>=4.5);}
for(const name of ['native-types','dependencies']){const r=read(`${phase}/evidence/${name}.json`);assert.equal(r.status,'PASS');assert.equal(r.sourceCommit,source);assert.equal(r.mobileBuildOrExport,false);assert.equal(hash(fs.readFileSync(r.raw)),r.rawSha256);if(name==='dependencies'){assert.equal(r.total,4);assert.equal(r.passed,4);assert.equal(r.failed,0);}}
const preserved=read(`${phase}/evidence/assertions-preserved.json`);assert.equal(preserved.originalAssertions,132);assert(preserved.records.every(r=>r.allRetained));assert.equal(preserved.oldManifestUnchanged,true);assert.equal(preserved.workflowUnchanged,true);
for(const name of ['before-source','initial-fixture-error','rejected-source-6d5a85ec']){const r=read(`${phase}/evidence/${name}.json`),bytes=fs.readFileSync(r.raw);assert.equal(hash(bytes),r.compressedSha256);assert.equal(hash(gunzipSync(bytes)),r.rawSha256);assert.equal(r.creditedAsCurrentPass,false);}
const matrix='docs/traceability/global-colours-20261216-rtm.json',m=read(matrix),old=JSON.parse(execFileSync('git',['show',plan.baseCommit+':'+matrix],{encoding:'utf8',maxBuffer:2**24}));assert.deepEqual(m.coverage,old.coverage);assert.equal(m.requirements.length,25);assert.equal(m.gates.length,25);assert.deepEqual(m.requirements.map(r=>r.id),old.requirements.map(r=>r.id));assert.match(m.releaseDecision,/NO-GO/);
for(let i=0;i<25;i++){const r=m.requirements[i],g=m.gates[i];if(plan.requirements.includes(r.id)){assert.equal(r.status,'PARTIAL');assert.equal(g.status,'PARTIAL');for(const f of r.evidence)assert(fs.existsSync(f),r.id+' missing '+f);}else{assert.deepEqual(r,old.requirements[i]);assert.deepEqual(g,old.gates[i]);}}
const baseline=read('docs/aurora-working-app/baseline-business-files.json');assert.equal(Object.keys(baseline.files).length,347);for(const[f,h]of Object.entries(baseline.files))assert.equal(hash(fs.readFileSync(f)),h,f);
console.log(JSON.stringify({status:'PASS',implementationCommit:source,sourceTests:95,nativeDependencyTests:4,contrastPairs:8,originalAssertionsRetained:132,originalRequirements:25,verified:18,partial:7,excluded:0,newMobileBuildOrExport:false,installedAcceptance:'OPEN',webDeployment:'UNCHANGED',operationalProductionDecision:'NO-GO unchanged'}));
