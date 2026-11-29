import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { reviewedOrderModalLPGHash } from "./reviewed-order-modal-lpg-source.mjs";
export async function reviewedOperationNotesHash(file, incoming) {
  const review = JSON.parse(
    await readFile(
      "docs/optional-operation-notes/reviewed-source.json",
      "utf8",
    ),
  );
  const entry = review.files[file];
  if (!entry || !/^[a-f0-9]{64}$/.test(incoming)) return reviewedOrderModalLPGHash(file, incoming);
  assert.equal(
    incoming,
    entry.baselineSha256,
    file + " optional operational notes historical baseline",
  );
  return reviewedOrderModalLPGHash(file, entry.sha256);
}
