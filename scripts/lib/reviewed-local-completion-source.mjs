import {reviewedOfflineLocalSourceHash} from './reviewed-offline-local-source.mjs';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
const hash=b=>createHash('sha256').update(b).digest('hex');
const SEAL='020f4f355fe277fab14a4990c523e3b2299ac0bf28ee1601d3d125c4523df2ca';
const verified=new Set();
/** Advance only this explicitly authorised local development delta. Retain every historical witness. */
export async function reviewedLocalCompletionSourceHash(file,incoming){
 const bytes=await readFile('docs/completion-local-20261202/source-changes.json');
 assert.equal(hash(bytes),SEAL,'local completion manifest cannot be altered');
 const report=JSON.parse(bytes),entry=report.sourceFiles[file];
 if(!entry)return reviewedOfflineLocalSourceHash(file,incoming);
 if(entry.before&&!verified.has(file)){
  assert.equal(hash(execFileSync('git',['show',report.baseCommit+':'+file],{maxBuffer:32*1024*1024})),entry.before,file+' committed local completion predecessor');verified.add(file);
 }
 assert(incoming===entry.before||incoming===entry.after,file+' unknown local completion historical baseline');
 const expected=await reviewedOfflineLocalSourceHash(file,entry.after);
 assert.equal(hash(await readFile(file)),expected,file+' unreviewed current source (local completion)');
 return expected;
}
