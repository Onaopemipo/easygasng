import {reviewedCurrentSourceHash} from "../scripts/lib/reviewed-current-source.mjs";
import {reviewedSeamlessSourceHash} from "../scripts/lib/reviewed-seamless-source.mjs";
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs/promises";
import { createHash } from "node:crypto";
import { reviewedPhoneOrderSourceHash } from "../scripts/lib/reviewed-phone-order-source.mjs";
test("PPAY-SOURCE: explicit phone prepayment continuation preserves prior release proofs, verifies exact changed/new files and rejects altered historical hashes", async () => {
  const r = JSON.parse(
    await fs.readFile(
      "docs/phone-order-payments/reviewed-source-changes.json",
      "utf8",
    ),
  );
  const hash = (b: any) => createHash("sha256").update(b).digest("hex");
  for (const [file, prior] of Object.entries(r.baseline)) {
    assert.equal(
      await reviewedCurrentSourceHash(file, await reviewedPhoneOrderSourceHash(file, prior)),
      hash(await fs.readFile(file)),
    );
    await assert.rejects(
      () => reviewedPhoneOrderSourceHash(file, "0".repeat(64)),
      /historical baseline/,
    );
  }
  for (const [file, h] of Object.entries(r.additions))
    assert.equal(hash(await fs.readFile(file)), await reviewedCurrentSourceHash(file, await reviewedSeamlessSourceHash(file,h)));
  assert(!Object.keys(r.files).some((f) => f.startsWith("apps/mobile/")));
});
