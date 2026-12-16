import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
const hash=bytes=>createHash('sha256').update(bytes).digest('hex');
const seal='e30a9278891dba576aedb6c39b41d96a9333420066123c5e295bdeb7741ce7fa';
/** Explicit continuation of the immutable review chain, not a new historical baseline. */
export async function reviewedAuroraSourceHash(file,incoming){
  const raw=await readFile('docs/aurora-working-app/source-changes.json');
  assert.equal(hash(raw),seal,'Aurora source manifest cannot be altered');
  const manifest=JSON.parse(raw),entry=manifest.sourceFiles[file];
  if(!entry)return incoming;
  assert(incoming===entry.before||incoming===entry.after,file+' unknown Aurora historical baseline');
  assert.equal(hash(execFileSync('git',['show',manifest.baseCommit+':'+file],{maxBuffer:2**24})),entry.before,file+' committed Aurora predecessor');
  assert.equal(hash(await readFile(file)),entry.after,file+' unreviewed table details source (Aurora continuation)');
  return entry.after;
}
