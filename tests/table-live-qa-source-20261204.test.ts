import {reviewedGlobalColourSourceHash} from '../scripts/lib/reviewed-global-colours-20261216-source.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import {reviewedTableLiveSourceHash} from '../scripts/lib/reviewed-table-live-qa-20261204-source.mjs';
test('TBL04-LIVE-SOURCE: one-file CSS repair retains the committed predecessor and rejects unknown source or forged review evidence', async () => {
  const path = 'docs/table-live-qa-20261204/source-changes.json';
  const raw = await fs.readFile(path), manifest = JSON.parse(raw.toString());
  const file = 'apps/web/app/record-details.css', bytes = await fs.readFile(file);
  assert.deepEqual(Object.keys(manifest.sourceFiles), [file]);
  const entry = manifest.sourceFiles[file];
  assert.equal(await reviewedTableLiveSourceHash(file, entry.before), await reviewedGlobalColourSourceHash(file, entry.after));
  await assert.rejects(reviewedTableLiveSourceHash(file, 'unknown'), /unknown live table baseline/);
  try {
    await fs.appendFile(file, '\n/* unreviewed */');
    await assert.rejects(reviewedTableLiveSourceHash(file, entry.before), /unreviewed (table details source|global colour source)/);
  } finally { await fs.writeFile(file, bytes); }
  try {
    await fs.appendFile(path, '\n');
    await assert.rejects(reviewedTableLiveSourceHash(file, entry.before), /manifest cannot be altered/);
  } finally { await fs.writeFile(path, raw); }
  assert.equal(await reviewedTableLiveSourceHash('unrelated-file', 'untouched'), 'untouched');
});
