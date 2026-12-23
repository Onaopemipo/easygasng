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
import { execFileSync } from "node:child_process";
import {
  nativeRemediesPreservesHistoricalFile,
  assertReviewedNativeRemedies,
  reviewedNativeRemediesSourceHash,
  reviewedNativeRemediesPredecessorSource,
} from "../scripts/lib/reviewed-native-remedies-20261222-source.mjs";
import {
  assertReviewedNoBuildPartials,
  withNoBuildPartialsVerificationScope,
} from "../scripts/lib/reviewed-no-build-partials-20261222-source.mjs";
import { reviewedGlobalColourSourceHash } from "../scripts/lib/reviewed-global-colours-20261216-source.mjs";
import { reviewedRetainedPredecessorSource } from "../scripts/lib/reviewed-retained-pages-20261220-source.mjs";
const hash = (b: any) => createHash("sha256").update(b).digest("hex");
test("NR22-SOURCE: exact native continuation verifies committed history and rejects unknown hashes, source/reviewer edits and forged manifests", async () => {
  const path =
      "docs/design-system/native-source-remedies-20261222/source-changes.json",
    raw = await readFile(path),
    m = JSON.parse(raw.toString()),
    file = "apps/mobile/MobileNextUI.tsx",
    bytes = await readFile(file);
  for (const [f, e] of Object.entries(m.files) as [string, any][]) {
    assert.equal(reviewedNativeRemediesSourceHash(f, e.before), e.after);
    assert.equal(reviewedNativeRemediesSourceHash(f, e.after), e.after);
    for (const incoming of ["unknown", undefined])
      assert.throws(
        () => reviewedNativeRemediesSourceHash(f, incoming),
        /unknown native remedies baseline/,
      );
  }
  assert.equal(nativeRemediesPreservesHistoricalFile(file, m.baseCommit), true);
  assert.equal(
    nativeRemediesPreservesHistoricalFile("apps/mobile/App.tsx", m.baseCommit),
    false,
  );
  assert.equal(
    nativeRemediesPreservesHistoricalFile(
      file,
      "5087ae944ac7126519536590b33d7bf566fad9e6",
    ),
    false,
  );
  const original = execFileSync("git", ["show", m.baseCommit + ":" + file]);
  assert.equal(hash(original), m.files[file].before);
  assert.equal(
    hash(reviewedNativeRemediesPredecessorSource(file, bytes)),
    hash(original),
  );
  assert.equal(
    hash(reviewedRetainedPredecessorSource(file, bytes.toString())),
    hash(original),
  );
  const old = JSON.parse(
    await readFile("docs/design-system/source-changes.json", "utf8"),
  );
  assert.equal(
    await reviewedGlobalColourSourceHash(file, old.sourceFiles[file].before),
    hash(bytes),
  );
  try {
    await writeFile(file, Buffer.concat([bytes, Buffer.from("\n")]));
    assert.throws(
      assertReviewedNativeRemedies,
      /unreviewed native remedies source/,
    );
    assert.throws(
      assertReviewedNoBuildPartials,
      /unreviewed native remedies source/,
    );
  } finally {
    await writeFile(file, bytes);
  }
  try {
    await writeFile(path, Buffer.concat([raw, Buffer.from("\n")]));
    assert.throws(assertReviewedNativeRemedies, /manifest cannot be altered/);
  } finally {
    await writeFile(path, raw);
  }
  const root = "scripts/lib/reviewed-native-remedies-20261222-source.mjs",
    reviewer = await readFile(root);
  try {
    await writeFile(root, Buffer.concat([reviewer, Buffer.from("\n")]));
    assert.throws(
      assertReviewedNativeRemedies,
      /reviewer differs from checked-out commit/,
    );
  } finally {
    await writeFile(root, reviewer);
  }
  assertReviewedNoBuildPartials();
});
test("NR22-SCOPE: existing operation closure also rejects native restored-time/bytes edits and atomic replacement without suppressing later clean resolutions", async () => {
  const file = "apps/mobile/MobileNextUI.tsx",
    bytes = await readFile(file),
    temp = file + ".nr22-test";
  for (const kind of ["restored-time", "restored-bytes-and-time", "atomic"]) {
    try {
      await assert.rejects(
        withNoBuildPartialsVerificationScope(async () => {
          assertReviewedNoBuildPartials();
          const st = await stat(file);
          if (kind === "atomic") {
            await writeFile(temp, bytes);
            await rename(temp, file);
          } else {
            const edited = Buffer.from(bytes);
            edited[edited.length - 2] ^= 1;
            await writeFile(file, edited);
            if (kind === "restored-bytes-and-time")
              await writeFile(file, bytes);
            await utimes(file, st.atime, st.mtime);
          }
        }),
        /changed during verification scope/,
      );
    } finally {
      await writeFile(file, bytes);
      await unlink(temp).catch((e: any) => {
        if (e.code !== "ENOENT") throw e;
      });
    }
    await withNoBuildPartialsVerificationScope(async () =>
      assertReviewedNoBuildPartials(),
    );
  }
});
