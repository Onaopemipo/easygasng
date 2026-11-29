import { reviewedAssignmentAcceptanceSourceHash } from "./reviewed-assignment-acceptance-source.mjs";
import { reviewedDriverSelectionSourceHash } from "./reviewed-driver-selection-source.mjs";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
const hash = (b) => createHash("sha256").update(b).digest("hex");
export async function reviewedPhoneOrderSourceHash(file, incoming) {
  const r = JSON.parse(
    await readFile(
      "docs/phone-order-payments/reviewed-source-changes.json",
      "utf8",
    ),
  );
  if (!r.files[file] || !/^[a-f0-9]{64}$/.test(incoming))
    return reviewedAssignmentAcceptanceSourceHash(
      file,
      await reviewedDriverSelectionSourceHash(file, incoming),
    );
  assert.equal(
    incoming,
    r.baseline[file],
    file + " phone-order historical baseline",
  );
  const doorstep = JSON.parse(
      await readFile(
        "docs/doorstep-refill/reviewed-source-changes.json",
        "utf8",
      ),
    ),
    visit = JSON.parse(
      await readFile(
        "docs/same-visit-orders/reviewed-source-changes.json",
        "utf8",
      ),
    );
  const prior =
    doorstep.files[file] ??
    doorstep.additions[file] ??
    visit.files[file] ??
    visit.additions[file] ??
    hash(
      execFileSync("git", ["show", r.baseCommit + ":" + file], {
        maxBuffer: 32 * 1024 * 1024,
      }),
    );
  assert.equal(prior, incoming, file + " retained pre-phone-payment source");
  return reviewedAssignmentAcceptanceSourceHash(
    file,
    await reviewedDriverSelectionSourceHash(file, r.files[file]),
  );
}
