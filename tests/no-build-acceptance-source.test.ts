import test from "node:test";
import assert from "node:assert/strict";
import {
  readFile,
  writeFile,
  stat,
  utimes,
  rename,
  unlink,
} from "node:fs/promises";
import { createHash } from "node:crypto";
import {
  assertReviewedNoBuildAcceptance,
  reviewedNoBuildAcceptanceSourceHash,
  reviewedNoBuildAcceptancePredecessorSource,
} from "../scripts/lib/reviewed-no-build-acceptance-20261223-source.mjs";
import {
  assertReviewedNoBuildPartials,
  withNoBuildPartialsVerificationScope,
} from "../scripts/lib/reviewed-no-build-partials-20261222-source.mjs";
const hash = (v: any) => createHash("sha256").update(v).digest("hex");
test("NB23-SOURCE: exact shared-day continuation preserves every predecessor and rejects unknown hashes, changed UI/reviewer bytes and forged manifests", async () => {
  const p =
      "docs/design-system/no-build-acceptance-20261223/source-changes.json",
    raw = await readFile(p),
    m = JSON.parse(raw.toString());
  for (const [f, e] of Object.entries(m.files) as [string, any][]) {
    assert.equal(reviewedNoBuildAcceptanceSourceHash(f, e.before), e.after);
    assert.equal(reviewedNoBuildAcceptanceSourceHash(f, e.after), e.after);
    for (const invalid of ["unapproved", undefined])
      assert.throws(
        () => reviewedNoBuildAcceptanceSourceHash(f, invalid),
        /unknown no-build acceptance baseline/,
      );
    if (e.before !== null)
      assert.equal(
        hash(reviewedNoBuildAcceptancePredecessorSource(f, await readFile(f))),
        e.before,
      );
  }
  const f = "apps/web/components/admin-overview.tsx",
    bytes = await readFile(f);
  try {
    await writeFile(f, Buffer.concat([bytes, Buffer.from("\n")]));
    assert.throws(
      assertReviewedNoBuildAcceptance,
      /unreviewed no-build acceptance source/,
    );
    assert.throws(
      assertReviewedNoBuildPartials,
      /unreviewed no-build acceptance source/,
    );
  } finally {
    await writeFile(f, bytes);
  }
  try {
    await writeFile(p, Buffer.concat([raw, Buffer.from("\n")]));
    assert.throws(
      assertReviewedNoBuildAcceptance,
      /manifest cannot be altered/,
    );
  } finally {
    await writeFile(p, raw);
  }
  const root = "scripts/lib/reviewed-no-build-acceptance-20261223-source.mjs",
    code = await readFile(root);
  try {
    await writeFile(root, Buffer.concat([code, Buffer.from("\n")]));
    assert.throws(
      assertReviewedNoBuildAcceptance,
      /reviewer differs from checked-out commit/,
    );
  } finally {
    await writeFile(root, code);
  }
  assertReviewedNoBuildPartials();
});
test("NB23-SCOPE: previous operation closure also rejects UI restored-time/bytes edits and atomic replacement, then permits a clean later scope", async () => {
  const f = "apps/web/components/admin-overview.tsx",
    bytes = await readFile(f),
    temp = f + ".nb23-test";
  for (const mode of ["restored-time", "restored-bytes-and-time", "atomic"]) {
    try {
      await assert.rejects(
        withNoBuildPartialsVerificationScope(async () => {
          assertReviewedNoBuildPartials();
          const old = await stat(f);
          if (mode === "atomic") {
            await writeFile(temp, bytes);
            await rename(temp, f);
          } else {
            const b = Buffer.from(bytes);
            b[b.length - 2] ^= 1;
            await writeFile(f, b);
            if (mode === "restored-bytes-and-time") await writeFile(f, bytes);
            await utimes(f, old.atime, old.mtime);
          }
        }),
        /changed during verification scope/,
      );
    } finally {
      await writeFile(f, bytes);
      await unlink(temp).catch((e: any) => {
        if (e.code !== "ENOENT") throw e;
      });
    }
    await withNoBuildPartialsVerificationScope(async () =>
      assertReviewedNoBuildPartials(),
    );
  }
});
