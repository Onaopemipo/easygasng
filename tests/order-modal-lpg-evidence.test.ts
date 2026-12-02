import {reviewedCurrentSourceHash} from "../scripts/lib/reviewed-current-source.mjs";
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs/promises";
import { createHash } from "node:crypto";
import { reviewedOrderModalLPGHash } from "../scripts/lib/reviewed-order-modal-lpg-source.mjs";

const root = "docs/order-modal-lpg/";
const json = async (p: string) => JSON.parse(await fs.readFile(p, "utf8"));
test("OMLPG-SOURCE: exact modal source continues retained baselines and rejects unknown historical hashes", async () => {
  const review = await json(root + "reviewed-source.json");
  assert.equal(Object.keys(review.files).length, 4);
  for (const [file, entry] of Object.entries(review.files) as any) {
    assert.equal(createHash("sha256").update(await fs.readFile(file)).digest("hex"), await reviewedCurrentSourceHash(file, await reviewedOrderModalLPGHash(file, entry.baselineSha256)), file);
    await assert.rejects(() => reviewedOrderModalLPGHash(file, "0".repeat(64)), /historical baseline/);
  }
  for (const [file, hash] of Object.entries(review.additions))
    assert.equal(createHash("sha256").update(await fs.readFile(file)).digest("hex"), await reviewedCurrentSourceHash(file, hash), file);
});
test("OMLPG-RELEASE: all483 isolated source files, candidate/stable guards, state preservation and actual same-modal navigation are evidenced without physical writes", async () => {
  const release = await json(root + "evidence/release-source.json");
  assert.equal(release.status, "PASS");
  assert.equal(release.uploadedSourceFilesVerified, 483);
  assert.equal(release.sourceMismatchCount, 0);
  assert.equal(release.changedFiles.length, 5);
  assert.equal(release.stableDeployment, release.candidateDeployment);
  assert.equal(release.stableReadyState, "READY");
  assert.equal(release.stableAliasMatches, true);
  assert.equal(release.databaseChanges, false);
  assert.equal(release.environmentChanges, false);
  assert.equal(release.nativeBuild, false);
  for (const mode of ["candidate", "stable"]) {
    const r = await json(root + "evidence/" + mode + "-hosted.json");
    assert.equal(r.status, "PASS");
    assert.equal(r.businessWrites, 0);
    assert.equal(r.ownSessionsRevoked, true);
    assert.deepEqual(r.checks.map((x: any) => x.id), ["OMLPG-H-READY", "OMLPG-H-CONTEXT", "OMLPG-H-GUARDS", "OMLPG-H-PRESERVE"]);
    assert(r.checks.every((x: any) => x.status === "PASS"));
  }
  const browser = await json(root + "evidence/browser-result.json");
  assert.equal(browser.status, "PASS");
  assert.equal(browser.businessWrites, 0);
  assert.equal(browser.ownBrowserSessionSignedOut, true);
  for (const [view, phrase] of [["overview", "Vehicle gas readiness"], ["calibration", "New calibration evidence reference"], ["load", "Physically loaded LPG mass"]]) {
    assert.match(await fs.readFile(root + "evidence/live-" + view + ".txt", "utf8"), new RegExp(phrase));
    const image = await fs.readFile(root + "evidence/live-" + view + ".jpg");
    assert(image.length > 1000);
    assert.equal(image.subarray(0, 3).toString("hex"), "ffd8ff");
  }
});
