import {reviewedGlobalColourSourceHash} from './reviewed-global-colours-20261216-source.mjs';
import{reviewedAppAuditSourceHash}from'./reviewed-app-ux-audit-20261204-source.mjs';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
const hash=b=>createHash('sha256').update(b).digest('hex');
export async function reviewedPhoneModalSourceHash(file,incoming){
 const bytes=await readFile('docs/phone-order-modal-20261204/source-changes.json');assert.equal(hash(bytes),'068285992bb3eb97c3269696f738f876f16d507d4c993bf18155cc41a93073b7','phone modal manifest cannot be altered');
 const m=JSON.parse(bytes);for(const[f,h]of Object.entries(m.newFiles))assert.equal(hash(await readFile(f)),await reviewedGlobalColourSourceHash(f,h),f+' unreviewed phone modal source');
 if(m.newFiles[file]){assert(incoming==null||incoming===m.newFiles[file],file+' unknown phone modal baseline');return reviewedGlobalColourSourceHash(file,m.newFiles[file]);}
 const e=m.sourceFiles[file];if(!e)return reviewedAppAuditSourceHash(file,incoming);
 assert(incoming===e.before||incoming===e.after,file+' unknown phone modal historical baseline');
 assert.equal(hash(execFileSync('git',['show',m.baseCommit+':'+file],{maxBuffer:32*1024*1024})),e.before,file+' committed phone modal predecessor');
 assert.equal(hash(await readFile(file)),e.after,file+' unreviewed phone modal source');return e.after;
}
