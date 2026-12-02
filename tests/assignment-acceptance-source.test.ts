import {reviewedCurrentSourceHash} from '../scripts/lib/reviewed-current-source.mjs';
import { reviewedDriverLoadSourceHash } from "../scripts/lib/reviewed-driver-load-source.mjs";
import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { createHash } from "node:crypto";
import { reviewedAssignmentAcceptanceSourceHash } from "../scripts/lib/reviewed-assignment-acceptance-source.mjs";
test("ACCEPT-SOURCE: exact web/native acceptance scope retains prior baseline proofs and rejects tampered historical source", async () => {
  const r = JSON.parse(
      await readFile(
        "docs/assignment-acceptance/reviewed-source-changes.json",
        "utf8",
      ),
    ),
    hash = async (f: string) =>
      createHash("sha256")
        .update(await readFile(f))
        .digest("hex");
  assert.equal(Object.keys(r.files).length, 5);
  assert.equal(Object.keys(r.additions).length, 2);
  assert.equal(Object.keys(r.mobileFiles).length, 6);
  for (const [f, h] of Object.entries({ ...r.baseline, ...r.nativeBaseline })) {
    assert.equal(
      await reviewedCurrentSourceHash(f,await reviewedAssignmentAcceptanceSourceHash(f, h)),
      await hash(f),
    );
    await assert.rejects(
      () => reviewedAssignmentAcceptanceSourceHash(f, "0".repeat(64)),
      /baseline/,
    );
  }
  for (const [f, h] of Object.entries({ ...r.additions, ...r.mobileFiles }))
    assert.equal(await hash(f), await reviewedCurrentSourceHash(f,await reviewedDriverLoadSourceHash(f, h)), f);
});
