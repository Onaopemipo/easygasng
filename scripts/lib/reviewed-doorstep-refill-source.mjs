import { reviewedPhoneOrderSourceHash } from "./reviewed-phone-order-source.mjs";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
const hash = (b) => createHash("sha256").update(b).digest("hex");
export async function reviewedDoorstepRefillSourceHash(file, incoming) {
  const r = JSON.parse(
    await readFile("docs/doorstep-refill/reviewed-source-changes.json", "utf8"),
  );
  if (!r.files[file] || !/^[a-f0-9]{64}$/.test(incoming))
    return reviewedPhoneOrderSourceHash(file, incoming);
  assert.equal(
    incoming,
    r.baseline[file],
    file + " doorstep-refill historical baseline",
  );
  const visit = JSON.parse(
    await readFile(
      "docs/same-visit-orders/reviewed-source-changes.json",
      "utf8",
    ),
  );
  const published = visit.files[file] ?? visit.additions[file];
  assert.equal(
    published ??
      hash(
        execFileSync("git", ["show", r.baseCommit + ":" + file], {
          maxBuffer: 32 * 1024 * 1024,
        }),
      ),
    incoming,
    file + " retained pre-correction source",
  );
  return reviewedPhoneOrderSourceHash(file, r.files[file]);
}
