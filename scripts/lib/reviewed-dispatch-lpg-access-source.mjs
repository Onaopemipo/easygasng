import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
export async function reviewedDispatchLPGAccessHash(file, incoming) {
  const review = JSON.parse(await readFile("docs/dispatch-lpg-access/reviewed-source.json", "utf8"));
  const entry = review.files[file];
  if (!entry || !/^[a-f0-9]{64}$/.test(incoming)) return incoming;
  assert.equal(incoming, entry.baselineSha256, file + " Dispatch LPG access historical baseline");
  return entry.sha256;
}
