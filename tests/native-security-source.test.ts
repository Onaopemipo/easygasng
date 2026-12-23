import test from "node:test";
import assert from "node:assert/strict";
import {
  readFile,
  writeFile,
  stat,
  utimes,
  rename,
  unlink,
  mkdtemp,
  symlink,
  rm,
} from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { createHash } from "node:crypto";
import { execFileSync } from "node:child_process";
import {
  assertReviewedNativeSecurity,
  reviewedNativeSecuritySourceHash,
  reviewedNativeSecurityPredecessorSource,
} from "../scripts/lib/reviewed-native-security-20261223-source.mjs";
import {
  withNoBuildPartialsVerificationScope,
  assertReviewedNoBuildPartials,
} from "../scripts/lib/reviewed-no-build-partials-20261222-source.mjs";
import { reviewedCurrentSourceHash } from "../scripts/lib/reviewed-current-source.mjs";
const hash = (b: any) => createHash("sha256").update(b).digest("hex");
test("NS23-SOURCE: exact dependency/security continuation rejects unknown histories, changed package/lock/reviewer bytes and forged manifests", async () => {
  const p =
      "docs/design-system/native-security-audit-20261223/source-changes.json",
    raw = await readFile(p),
    m = JSON.parse(raw.toString());
  for (const [f, e] of Object.entries(m.files) as [string, any][]) {
    assert.equal(reviewedNativeSecuritySourceHash(f, e.before), e.after);
    assert.equal(reviewedNativeSecuritySourceHash(f, e.after), e.after);
    for (const incoming of ["unknown", undefined])
      assert.throws(
        () => reviewedNativeSecuritySourceHash(f, incoming),
        /unknown native security baseline/,
      );
    if (e.before !== null)
      assert.equal(
        hash(execFileSync("git", ["show", m.baseCommit + ":" + f])),
        e.before,
      );
  }
  for (const f of [
    "apps/mobile/package.json",
    "apps/mobile/package-lock.json",
  ]) {
    const bytes = await readFile(f);
    assert.equal(
      await reviewedCurrentSourceHash(
        f,
        JSON.parse(
          (
            await readFile(
              "docs/settings-simple-20261129/current-source-seal.json",
            )
          ).toString(),
        ).files[f],
      ),
      hash(bytes),
    );
    assert.equal(
      hash(reviewedNativeSecurityPredecessorSource(f, bytes)),
      m.files[f].before,
    );
    try {
      await writeFile(f, Buffer.concat([bytes, Buffer.from("\n")]));
      assert.throws(
        assertReviewedNativeSecurity,
        /unreviewed native security source/,
      );
      assert.throws(
        assertReviewedNoBuildPartials,
        /unreviewed native security source/,
      );
    } finally {
      await writeFile(f, bytes);
    }
  }
  try {
    await writeFile(p, Buffer.concat([raw, Buffer.from("\n")]));
    assert.throws(assertReviewedNativeSecurity, /manifest cannot be altered/);
  } finally {
    await writeFile(p, raw);
  }
  const root = "scripts/lib/reviewed-native-security-20261223-source.mjs",
    bytes = await readFile(root);
  try {
    await writeFile(root, Buffer.concat([bytes, Buffer.from("\n")]));
    assert.throws(
      assertReviewedNativeSecurity,
      /reviewer differs from checked-out commit/,
    );
  } finally {
    await writeFile(root, bytes);
  }
  assertReviewedNoBuildPartials();
  // Reproduce native CI: shallow clone, actual app working directory and plain
  // Node dependency test command. Installed packages are reused without builds.
  const clone = await mkdtemp(join(tmpdir(), "easygas-ns23-shallow-"));
  try {
    execFileSync("git", [
      "clone",
      "--quiet",
      "--no-local",
      "--depth=1",
      pathToFileURL(process.cwd()).href,
      clone,
    ]);
    assert.equal(
      execFileSync("git", ["rev-parse", "--is-shallow-repository"], {
        cwd: clone,
        encoding: "utf8",
      }).trim(),
      "true",
    );
    await symlink(
      join(process.cwd(), "apps/mobile/node_modules"),
      join(clone, "apps/mobile/node_modules"),
      "dir",
    );
    const isolatedEnvironment = { ...process.env };
    delete isolatedEnvironment.NODE_TEST_CONTEXT;
    isolatedEnvironment.NODE_OPTIONS =
      `${isolatedEnvironment.NODE_OPTIONS ?? ""} --preserve-symlinks`.trim();
    const result = execFileSync(
      process.execPath,
      ["--test", "../../tests/mobile-dependencies.test.ts"],
      {
        cwd: join(clone, "apps/mobile"),
        encoding: "utf8",
        timeout: 90000,
        env: isolatedEnvironment,
      },
    );
    assert.match(result, /# pass 4|ℹ pass 4/);
    assert.match(result, /# fail 0|ℹ fail 0/);
    assert.equal(
      execFileSync("git", ["rev-parse", m.baseCommit + "^{commit}"], {
        cwd: clone,
        encoding: "utf8",
      }).trim(),
      m.baseCommit,
    );
  } finally {
    await rm(clone, { recursive: true, force: true });
  }
});
test("NS23-SCOPE: original closing identity checks also reject dependency restored-time/bytes edits and atomic replacement; clean later scopes still work", async () => {
  const f = "apps/mobile/package-lock.json",
    bytes = await readFile(f),
    temp = f + ".ns23-test";
  for (const kind of ["restored-time", "restored-bytes-and-time", "atomic"]) {
    try {
      await assert.rejects(
        withNoBuildPartialsVerificationScope(async () => {
          assertReviewedNoBuildPartials();
          const old = await stat(f);
          if (kind === "atomic") {
            await writeFile(temp, bytes);
            await rename(temp, f);
          } else {
            const b = Buffer.from(bytes);
            b[b.length - 2] ^= 1;
            await writeFile(f, b);
            if (kind === "restored-bytes-and-time") await writeFile(f, bytes);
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
