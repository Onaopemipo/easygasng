import {reviewedCurrentSourceHash} from "../scripts/lib/reviewed-current-source.mjs";
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs/promises";
import { createHash } from "node:crypto";
import { execFileSync } from "node:child_process";
import { reviewedOperationNotesHash } from "../scripts/lib/reviewed-operation-notes-source.mjs";
const root = "docs/optional-operation-notes/";
const json = async (p: string) => JSON.parse(await fs.readFile(p, "utf8"));
const hash = (v: any) => createHash("sha256").update(v).digest("hex");
test("ONOTE-SOURCE: exact optional-note scope continues retained hashes and rejects tampering without relabelling prior runtime evidence", async () => {
  const review = await json(root + "reviewed-source.json");
  assert.equal(Object.keys(review.files).length, 13);
  for (const [file, entry] of Object.entries(review.files) as any) {
    assert.equal(hash(await fs.readFile(file)), await reviewedCurrentSourceHash(file, await reviewedOperationNotesHash(file, entry.baselineSha256)), file);
    assert.equal(
      await reviewedCurrentSourceHash(file, await reviewedOperationNotesHash(file, entry.baselineSha256)),
      hash(await fs.readFile(file)),
    );
    await assert.rejects(
      () => reviewedOperationNotesHash(file, "0".repeat(64)),
      /historical baseline/,
    );
  }
  for (const [file, sha] of Object.entries(review.additions))
    assert.equal(hash(await fs.readFile(file)), await reviewedCurrentSourceHash(file, sha), file);
  const old = await json("docs/ios-driver-journey/reviewed-source.json");
  const runtime = await json(
    "docs/ios-driver-journey/evidence/runtime-verification.json",
  );
  for (const [file, entry] of Object.entries(old.files) as any)
    assert.equal(entry.sha256, runtime.sourceHashes[file], file);
});
test("ONOTE-CONFIG-SCOPE: exact historical Android-plugin normalization preserves both committed prior config and original full iOS runtime hash", async () => {
  const entry = (await json("docs/ios-driver-journey/reviewed-source.json"))
    .files["apps/mobile/app.config.js"];
  const plugins =
    '    "./plugins/with-workmanager-room",\n    ["./plugins/with-local-android-network", { enabled: localDemo }],\n';
  const prior = execFileSync(
      "git",
      [
        "show",
        entry.normalizationBaselineCommit + ":apps/mobile/app.config.js",
      ],
      { encoding: "utf8" },
    ),
    current = await fs.readFile("apps/mobile/app.config.js", "utf8");
  assert(prior.includes(plugins) && current.includes(plugins));
  assert.equal(hash(prior), entry.baselineSha256);
  assert.equal(hash(current),await reviewedCurrentSourceHash("apps/mobile/app.config.js",entry.sha256));
  const released=execFileSync("git",["show","eaae972aa0863c174e127de9f14355e01fa93f6a:apps/mobile/app.config.js"],{encoding:"utf8"});
  assert.equal(hash(released),entry.sha256);
  assert.equal(
    hash(prior.replace(plugins, "")),
    entry.normalizedBaselineSha256,
  );
  assert.equal(hash(released.replace(plugins, "")), entry.normalizedSha256);
});
test("ONOTE-RELEASE: all482 uploaded source files match the scoped release; candidate/stable guards and read-only state preservation plus live optional form are evidenced", async () => {
  const release = await json(root + "evidence/release-source.json");
  assert.equal(release.status, "PASS");
  assert.equal(release.uploadedSourceFilesVerified, 482);
  assert.equal(release.sourceMismatchCount, 0);
  assert.equal(release.changedFiles.length, 14);
  assert.equal(release.stableDeployment, release.candidateDeployment);
  assert.equal(release.stableReadyState, "READY");
  assert.equal(release.stableAliasMatches, true);
  assert.equal(release.databaseChanges, false);
  assert.equal(release.environmentChanges, false);
  assert.equal(release.nativeBuild, false);
  assert.match(release.retainedUnpublishedWork, /excluded/);
  for (const mode of ["candidate", "stable"]) {
    const report = await json(root + "evidence/" + mode + "-hosted.json");
    assert.equal(report.status, "PASS");
    assert.equal(report.businessWrites, 0);
    assert.equal(report.ownSessionsRevoked, true);
    assert.deepEqual(
      report.checks.map((r: any) => r.id),
      [
        "ONOTE-H-READY",
        "ONOTE-H-OPTIONAL",
        "ONOTE-H-GUARDS",
        "ONOTE-H-PRESERVE",
      ],
    );
    assert(report.checks.every((r: any) => r.status === "PASS"));
  }
  const browser = await json(root + "evidence/browser-result.json");
  assert.equal(browser.status, "PASS");
  assert.equal(browser.businessWrites, 0);
  assert.equal(browser.submittedStatus, false);
  assert.equal(browser.ownBrowserSessionSignedOut, true);
  assert.match(
    await fs.readFile(root + "evidence/live-optional-note.txt", "utf8"),
    /Operational note.*optional/,
  );
  const image = await fs.readFile(root + "evidence/live-optional-note.jpg");
  assert(image.length > 1000);
  assert.equal(image.subarray(0, 3).toString("hex"), "ffd8ff");
});
