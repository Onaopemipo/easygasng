import {reviewedAuthCompactSourceHash} from './reviewed-auth-compact-20261216-source.mjs';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
const hash=bytes=>createHash('sha256').update(bytes).digest('hex');
const seal='9873493e9383387d26d4835aca4bb109c34b15b9f5916298c1b159a32e2adcb3';
/** Explicit continuation of the immutable review chain, not a new historical baseline. */
export async function reviewedAuroraSourceHash(file,incoming){
  const raw=await readFile('docs/aurora-working-app/source-changes.json');
  assert.equal(hash(raw),seal,'Aurora source manifest cannot be altered');
  const manifest=JSON.parse(raw),entry=manifest.sourceFiles[file];
  if(!entry)return reviewedAuthCompactSourceHash(file,incoming);
  assert(incoming===entry.before||incoming===entry.after,file+' unknown Aurora historical baseline');
  assert.equal(hash(execFileSync('git',['show',manifest.baseCommit+':'+file],{maxBuffer:2**24})),entry.before,file+' committed Aurora predecessor');
  const expected=await reviewedAuthCompactSourceHash(file,entry.after);
  assert.equal(hash(await readFile(file)),expected,file+' unreviewed table details source (Aurora continuation)');
  return expected;
}
