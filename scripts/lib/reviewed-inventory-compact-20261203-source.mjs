import {reviewedGlobalColourSourceHash} from './reviewed-global-colours-20261216-source.mjs';
import{reviewedReconciliationSourceHash}from'./reviewed-reconciliation-actions-20261203-source.mjs';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
const hash=b=>createHash('sha256').update(b).digest('hex');
export async function reviewedInventoryCompactSourceHash(file,incoming){
 const bytes=await readFile('docs/inventory-compact-20261203/source-changes.json');assert.equal(hash(bytes),'d348be532f2589a16aa246f015c5ddfad70490b176b8eef4057b12700f6adea6','inventory compact manifest cannot be altered');
 const m=JSON.parse(bytes);for(const [f,h]of Object.entries(m.newFiles))assert.equal(hash(await readFile(f)),await reviewedGlobalColourSourceHash(f,h),f+' unreviewed compact inventory source');
 if(m.newFiles[file]){assert(incoming==null||incoming===m.newFiles[file],file+' unknown compact inventory baseline');return reviewedGlobalColourSourceHash(file,m.newFiles[file]);}
 const e=m.sourceFiles[file];if(!e)return reviewedReconciliationSourceHash(file,incoming);
 assert(incoming===e.before||incoming===e.after,file+' unknown compact inventory historical baseline');
 assert.equal(hash(execFileSync('git',['show',m.baseCommit+':'+file],{maxBuffer:32*1024*1024})),e.before,file+' committed compact inventory predecessor');
 const expected=await reviewedReconciliationSourceHash(file,e.after);assert.equal(hash(await readFile(file)),expected,file+' unreviewed compact inventory source');return expected;
}
