import{reviewedPhoneModalSourceHash}from'./reviewed-phone-order-modal-20261204-source.mjs';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
const hash=b=>createHash('sha256').update(b).digest('hex');
export async function reviewedReconciliationSourceHash(file,incoming){
 const bytes=await readFile('docs/reconciliation-actions-20261203/source-changes.json');assert.equal(hash(bytes),'0449f3746a81d0dcee4597432ea0b09619779918efcca0c69bdae9c618123589','reconciliation manifest cannot be altered');
 const m=JSON.parse(bytes);for(const[f,h]of Object.entries(m.newFiles))assert.equal(hash(await readFile(f)),await reviewedPhoneModalSourceHash(f,h),f+' unreviewed reconciliation source');
 if(m.newFiles[file]){assert(incoming==null||incoming===m.newFiles[file],file+' unknown reconciliation baseline');return reviewedPhoneModalSourceHash(file,m.newFiles[file]);}
 const e=m.sourceFiles[file];if(!e)return reviewedPhoneModalSourceHash(file,incoming);
 assert(incoming===e.before||incoming===e.after,file+' unknown reconciliation historical baseline');
 assert.equal(hash(execFileSync('git',['show',m.baseCommit+':'+file],{maxBuffer:32*1024*1024})),e.before,file+' committed reconciliation predecessor');
 const expected=await reviewedPhoneModalSourceHash(file,e.after);assert.equal(hash(await readFile(file)),expected,file+' unreviewed reconciliation source');return expected;
}
