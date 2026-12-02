import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { reviewedDispatchLPGAccessHash } from "./reviewed-dispatch-lpg-access-source.mjs";
export async function reviewedOrderModalLPGHash(file, incoming) {
  const review = JSON.parse(
    await readFile("docs/order-modal-lpg/reviewed-source.json", "utf8"),
  );
  const entry = review.files[file];
  if (!entry || !/^[a-f0-9]{64}$/.test(incoming)) return reviewedDispatchLPGAccessHash(file, incoming);
  assert.equal(
    incoming,
    entry.baselineSha256,
    file + " order modal LPG historical baseline",
  );
  return reviewedDispatchLPGAccessHash(file, entry.sha256);
}
