import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { reviewedOperationNotesHash } from "./reviewed-operation-notes-source.mjs";
export async function reviewedDriverLoadReadinessHash(file, incoming) {
  const review = JSON.parse(
    await readFile("docs/driver-load-readiness/reviewed-source.json", "utf8"),
  );
  const entry = review.files[file];
  if (!entry?.baselineSha256 || !/^[a-f0-9]{64}$/.test(incoming))
    return reviewedOperationNotesHash(file, incoming);
  assert.equal(
    incoming,
    entry.baselineSha256,
    file + " driver load readiness historical baseline",
  );
  return reviewedOperationNotesHash(file, entry.sha256);
}
