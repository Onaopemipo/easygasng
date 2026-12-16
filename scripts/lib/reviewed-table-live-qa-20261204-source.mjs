import {reviewedGlobalColourSourceHash} from './reviewed-global-colours-20261216-source.mjs';
import assert from 'node:assert/strict';
import {reviewedAuroraSourceHash} from './reviewed-aurora-working-app-source.mjs';
import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
const hash = bytes => createHash('sha256').update(bytes).digest('hex');
const predecessors = new Set();
export async function reviewedTableLiveSourceHash(file, incoming) {
  const bytes = await readFile('docs/table-live-qa-20261204/source-changes.json');
  assert.equal(hash(bytes), '6ae7b06e949984af1ce36a06e84fd1c06a9f212f8e6269c821431788168914ab', 'live table manifest cannot be altered');
  const manifest = JSON.parse(bytes), entry = manifest.sourceFiles[file];
  if (!entry) return reviewedAuroraSourceHash(file,incoming);
  assert(incoming === entry.before || incoming === entry.after, file + ' unknown live table baseline');
  const proof = manifest.baseCommit + ':' + file + ':' + entry.before;
  if (!predecessors.has(proof)) {
    assert.equal(hash(execFileSync('git', ['show', manifest.baseCommit + ':' + file])), entry.before, file + ' committed live table predecessor');
    predecessors.add(proof);
  }
  const expected = await reviewedGlobalColourSourceHash(file, entry.after);
  assert.equal(hash(await readFile(file)), expected, file + ' unreviewed table details source (live acceptance)');
  return expected;
}
