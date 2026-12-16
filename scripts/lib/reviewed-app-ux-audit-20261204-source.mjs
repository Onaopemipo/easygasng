import {reviewedGlobalColourSourceHash} from './reviewed-global-colours-20261216-source.mjs';
import{reviewedTableDetailsSourceHash}from'./reviewed-table-details-20261204-source.mjs';
import assert from 'node:assert/strict';import{readFile}from'node:fs/promises';import{createHash}from'node:crypto';import{execFileSync}from'node:child_process';
const hash=b=>createHash('sha256').update(b).digest('hex');
export async function reviewedAppAuditSourceHash(file,incoming){
 const bytes=await readFile('docs/app-ux-audit-20261204/source-changes.json');assert.equal(hash(bytes),'512026848c6a5388d534163b78590cdb59ffc3f222c03d55c2ba97be78447822','app audit manifest cannot be altered');
 const m=JSON.parse(bytes);for(const[f,h]of Object.entries(m.newFiles))assert.equal(hash(await readFile(f)),await reviewedGlobalColourSourceHash(f,h),f+' unreviewed app audit source');
 if(m.newFiles[file]){assert(incoming==null||incoming===m.newFiles[file],file+' unknown app audit baseline');return reviewedGlobalColourSourceHash(file,m.newFiles[file]);}
 const e=m.sourceFiles[file];if(!e)return reviewedTableDetailsSourceHash(file,incoming);
 assert(incoming===e.before||incoming===e.after,file+' unknown app audit historical baseline');
 assert.equal(hash(execFileSync('git',['show',m.baseCommit+':'+file],{maxBuffer:32*1024*1024})),e.before,file+' committed app audit predecessor');
 const expected=await reviewedTableDetailsSourceHash(file,e.after);assert.equal(hash(await readFile(file)),expected,file+' unreviewed app audit source');return expected;
}
