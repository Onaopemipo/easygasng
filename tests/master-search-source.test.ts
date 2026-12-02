import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { createHash } from "node:crypto";
import { execFileSync } from "node:child_process";
import { reviewedMasterSearchSourceHash } from "../scripts/lib/reviewed-master-search-source.mjs";
test("MSR29-SOURCE: bounded successor manifest preserves baseline and rejects unknown historical hashes", async () => {
  const hash = (b: Buffer) => createHash("sha256").update(b).digest("hex"),
    manifest = JSON.parse(
      await readFile("docs/master-search-20261129/source-changes.json", "utf8"),
    );
  assert.equal(manifest.baseCommit, "ba0b7ed");
  assert.equal(Object.keys(manifest.sourceFiles).length, 10);
  for (const [file, entry] of Object.entries(manifest.sourceFiles) as any) {
    let before = null;
    try {
      before = hash(
        execFileSync("git", ["show", "ba0b7ed:" + file], {
          stdio: ["ignore", "pipe", "ignore"],
        }),
      );
    } catch {}
    assert.equal(entry.before, before);
    assert.equal(
      await reviewedMasterSearchSourceHash(file, before),
      hash(await readFile(file)),
    );
    await assert.rejects(
      () => reviewedMasterSearchSourceHash(file, "0".repeat(64)),
      /historical baseline/,
    );
  }
  assert.equal(
    await reviewedMasterSearchSourceHash("outside-reviewed-scope", "sentinel"),
    "sentinel",
  );
  assert(
    !Object.keys(manifest.sourceFiles).some((x) =>
      /migrations|mobile|auth|settings|orders\.ts/.test(x),
    ),
  );
});
