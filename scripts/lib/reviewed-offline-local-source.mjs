import {reviewedVehicleCapacitySourceHash} from './reviewed-vehicle-capacity-source.mjs';
import assert from 'node:assert/strict';import{readFile}from'node:fs/promises';import{createHash}from'node:crypto';import{execFileSync}from'node:child_process';
const hash=b=>createHash('sha256').update(b).digest('hex');
const SEAL='e515a5c0328c8c5bfd39268c04ac1886e24ded54f072bf6c7e5d0a13d61cc5ba';
export async function reviewedOfflineLocalSourceHash(file,incoming){
 const bytes=await readFile('docs/offline-local-20261202/source-changes.json');assert.equal(hash(bytes),SEAL,'offline local manifest cannot be altered');const m=JSON.parse(bytes),e=m.sourceFiles[file];if(!e)return reviewedVehicleCapacitySourceHash(file,incoming);
 assert(incoming===e.before||incoming===e.after,file+' unknown offline historical baseline');
 if(e.before){const prior=hash(execFileSync('git',['show',m.baseCommit+':'+file],{maxBuffer:32*1024*1024}));if(prior!==e.before){const parent=await readFile(m.predecessorManifest);assert.equal(hash(parent),m.predecessorSha256,'prior local manifest retained');const old=JSON.parse(parent).sourceFiles[file];assert.equal(old?.after,e.before,file+' prior local completion witness');assert.equal(old?.before,prior,file+' committed predecessor');}}
 const expected=await reviewedVehicleCapacitySourceHash(file,e.after);assert.equal(hash(await readFile(file)),expected,file+' unreviewed offline local source');return expected;
}
