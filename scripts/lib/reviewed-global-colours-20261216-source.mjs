import assert from 'node:assert/strict';import {readFile} from 'node:fs/promises';import {createHash} from 'node:crypto';import {execFileSync} from 'node:child_process';
const hash=b=>createHash('sha256').update(b).digest('hex');
const seal='26300b9de1a7e84e0a5ddcffc64b04b09d14c2d981fc76552ea551931c4cd9ea';
export async function reviewedGlobalColourSourceHash(file,incoming){
 const raw=await readFile('docs/design-system/source-changes.json');assert.equal(hash(raw),seal,'global colour manifest cannot be altered');
 const m=JSON.parse(raw);for(const[f,h]of Object.entries(m.newFiles))assert.equal(hash(await readFile(f)),h,f+' unreviewed global colour addition');
 const e=m.sourceFiles[file];if(!e){if(m.newFiles[file]){assert(incoming==null||incoming===m.newFiles[file],file+' unknown global colour addition');return m.newFiles[file];}return incoming;}
 assert(incoming===e.before||incoming===e.after,file+' unknown global colour baseline');
 assert.equal(hash(execFileSync('git',['show',m.baseCommit+':'+file],{maxBuffer:2**24})),e.before,file+' committed global colour predecessor');
 assert.equal(hash(await readFile(file)),e.after,file+' unreviewed global colour source');return e.after;
}
