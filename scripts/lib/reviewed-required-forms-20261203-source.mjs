import {reviewedGlobalColourSourceHash} from './reviewed-global-colours-20261216-source.mjs';
import{reviewedInventoryCompactSourceHash}from'./reviewed-inventory-compact-20261203-source.mjs';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
const hash=b=>createHash('sha256').update(b).digest('hex');
export async function reviewedRequiredFormsSourceHash(file,incoming){
 const bytes=await readFile('docs/forms-required-only-20261203/source-changes.json');
 assert.equal(hash(bytes),'952d2616a5bf35aee4b405d253e72c6545498914de456373dfc9d31df5c52367','required-only forms manifest cannot be altered');
 assert.equal(hash(await readFile('docs/forms-required-only-20261203/baseline-inventory.json')),'59a3c87f7cf066106f46cfc8ce694749183d96afdc9916f5c9eaf0d39e52e329','required-only forms baseline cannot be altered');
 const m=JSON.parse(bytes);
 for(const[f,h]of Object.entries(m.newFiles))assert.equal(hash(await readFile(f)),await reviewedGlobalColourSourceHash(f,h),f+' unreviewed required-only forms source');
 if(m.newFiles[file]){assert(incoming==null||incoming===m.newFiles[file],file+' unknown required-only forms historical baseline');return reviewedGlobalColourSourceHash(file,m.newFiles[file]);}
 const e=m.sourceFiles[file];if(!e)return reviewedInventoryCompactSourceHash(file,incoming);
 assert(incoming===e.before||incoming===e.after,file+' unknown required-only forms historical baseline');
 assert.equal(hash(execFileSync('git',['show',m.baseCommit+':'+file],{maxBuffer:32*1024*1024})),e.before,file+' committed required-only forms predecessor');
 const expected=await reviewedInventoryCompactSourceHash(file,e.after);assert.equal(hash(await readFile(file)),expected,file+' unreviewed required-only forms source');return expected;
}
