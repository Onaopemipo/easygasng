import {reviewedBranchSetupDesignSourceHash} from './reviewed-branch-setup-design-source.mjs';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
const hash=b=>createHash('sha256').update(b).digest('hex');
const SEAL='31b64b55e69fba479fbf2b096a8bbce2bfd342ed2d45c4ea0016b62c56bbc017';
export async function reviewedVehicleCapacitySourceHash(file,incoming){
 const bytes=await readFile('docs/vehicle-capacity-20261203/source-changes.json');
 assert.equal(hash(bytes),SEAL,'vehicle capacity manifest cannot be altered');
 const m=JSON.parse(bytes),e=m.sourceFiles[file];if(!e)return reviewedBranchSetupDesignSourceHash(file,incoming);
 assert(incoming===e.before||incoming===e.after,file+' unknown vehicle capacity historical baseline');
 assert.equal(hash(execFileSync('git',['show',m.baseCommit+':'+file],{maxBuffer:32*1024*1024})),e.before,file+' committed vehicle capacity predecessor');
 const expected=await reviewedBranchSetupDesignSourceHash(file,e.after);assert.equal(hash(await readFile(file)),expected,file+' unreviewed vehicle capacity source');
 return expected;
}
