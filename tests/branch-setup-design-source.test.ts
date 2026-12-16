import {reviewedTableDetailsSourceHash} from "../scripts/lib/reviewed-table-details-20261204-source.mjs";
import test from "node:test";
import assert from "node:assert/strict";
import { readFile, writeFile } from "node:fs/promises";
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { reviewedBranchSetupDesignSourceHash } from "../scripts/lib/reviewed-branch-setup-design-source.mjs";
const hash = (b: Uint8Array) => createHash("sha256").update(b).digest("hex");
test("BS03-SOURCE: exact three-path presentation delta preserves committed predecessors and rejects unknown incoming hashes", async () => {
  const m = JSON.parse(
    await readFile(
      "docs/branch-setup-design-20261203/source-changes.json",
      "utf8",
    ),
  );
  assert.deepEqual(Object.keys(m.sourceFiles).sort(), [
    "apps/web/components/branch-setup.module.css",
    "apps/web/components/dispatch-centre.tsx",
    "apps/web/components/dispatch-setup.tsx",
  ]);
  for (const [f, e] of Object.entries(m.sourceFiles) as [string, any][]) {
    if (e.before !== null)
      assert.equal(
        hash(execFileSync("git", ["show", m.baseCommit + ":" + f])),
        e.before,
      );
    assert.equal(
      await reviewedBranchSetupDesignSourceHash(f, e.before),
      await reviewedTableDetailsSourceHash(f, e.after),
    );
    await assert.rejects(
      () => reviewedBranchSetupDesignSourceHash(f, "0".repeat(64)),
      /historical baseline/,
    );
  }
  assert.equal(
    await reviewedBranchSetupDesignSourceHash("unrelated", "unchanged"),
    "unchanged",
  );
});
test("BS03-TAMPER: altered stylesheet and a forged scope manifest fail closed and original bytes are restored", async () => {
  const file = "apps/web/components/branch-setup.module.css",
    p = "docs/branch-setup-design-20261203/source-changes.json",
    code = await readFile(file),
    bytes = await readFile(p),
    m = JSON.parse(bytes.toString());
  try {
    await writeFile(
      file,
      Buffer.concat([code, Buffer.from("\n/* synthetic unreviewed edit */\n")]),
    );
    await assert.rejects(
      () =>
        reviewedBranchSetupDesignSourceHash(file, m.sourceFiles[file].before),
      /unreviewed (branch setup|global colour source)/,
    );
  } finally {
    await writeFile(file, code);
  }
  try {
    await writeFile(p, JSON.stringify({ ...m, sourceFiles: {} }));
    await assert.rejects(
      () => reviewedBranchSetupDesignSourceHash(file, null),
      /manifest cannot be altered/,
    );
  } finally {
    await writeFile(p, bytes);
  }
});
