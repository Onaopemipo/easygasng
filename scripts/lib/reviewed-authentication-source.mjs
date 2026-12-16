import {reviewedColourCiRepairSourceHash} from './reviewed-colour-ci-repair-20261217-source.mjs';
import{reviewedOfflineLocalSourceHash}from'./reviewed-offline-local-source.mjs';
import {reviewedDailyFulfilmentSourceHash} from "./reviewed-daily-fulfilment-source.mjs";
import {reviewedDailyGPSSourceHash} from './reviewed-daily-gps-source.mjs';
import {reviewedCurrentSourceHash} from "./reviewed-current-source.mjs";
import {reviewedSeamlessSourceHash} from "./reviewed-seamless-source.mjs";
import { reviewedAssignmentAcceptanceSourceHash } from "./reviewed-assignment-acceptance-source.mjs";
import { reviewedSameVisitSourceHash } from "./reviewed-same-visit-source.mjs";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
const digest = (b) => createHash("sha256").update(b).digest("hex");
const original = [
  "apps/mobile/App.tsx",
  "apps/mobile/DriverSignIn.tsx",
  "apps/mobile/NativeEntry.tsx",
  "apps/mobile/ScreenTransition.tsx",
  "apps/mobile/TechnicianSignIn.tsx",
  "apps/mobile/typography.tsx",
  "apps/web/app/layout.tsx",
  "apps/web/components/phone-completion.tsx",
  "apps/web/components/site.tsx",
  "apps/web/components/workflows.tsx",
];
const added = [
  "apps/mobile/AuthPresentation.tsx",
  "apps/mobile/AuthRecovery.tsx",
  "apps/web/app/auth.css",
  "apps/web/components/auth-link-entry.tsx",
  "apps/web/components/auth-presentation.tsx",
  "apps/web/components/auth-recovery-request.tsx",
  "apps/web/components/auth-request.ts",
  "packages/business-rules/src/auth-request.ts",
];
async function review() {
  const r = JSON.parse(
    await readFile("docs/auth-redesign/reviewed-source-changes.json", "utf8"),
  );
  assert.deepEqual(Object.keys(r.files).sort(), original);
  assert.deepEqual(Object.keys(r.additions).sort(), added);
  return r;
}
/** Only a known, committed frontend transition is accepted. Earlier proof bytes remain intact. */
export async function reviewedAuthenticationSourceHash(file, incoming) {
  const r = await review();
  if (!r.files[file]) return reviewedSameVisitSourceHash(file, incoming);
  assert.equal(
    incoming,
    r.baseline[file],
    file + " authentication historical baseline",
  );
  assert.equal(
    digest(
      execFileSync("git", ["show", r.baseCommit + ":" + file], {
        maxBuffer: 32 * 1024 * 1024,
      }),
    ),
    incoming,
    file + " committed pre-authentication source",
  );
  assert.equal(
    digest(await readFile(file)),
    await reviewedCurrentSourceHash(file, await reviewedSeamlessSourceHash(file,r.files[file])),
    file + " reviewed authentication current source",
  );
  return reviewedSeamlessSourceHash(file,r.files[file]);
}
/** Retains a historical no-native-change assertion, then validates the later approved exact scope. */
export async function assertReviewedAuthenticationNativeScope(historicalBase) {
  const r = await review();
  assert.equal(
    execFileSync(
      "git",
      ["diff", historicalBase, r.baseCommit, "--", "apps/mobile"],
      { encoding: "utf8" },
    ),
    "",
    "historical native preservation before authentication",
  );
  const diff = execFileSync(
    "git",
    ["diff", "--name-only", r.baseCommit, "--", "apps/mobile"],
    { encoding: "utf8" },
  )
    .trim()
    .split("\n")
    .filter(Boolean);
  const untracked = execFileSync(
    "git",
    ["ls-files", "--others", "--exclude-standard", "apps/mobile"],
    { encoding: "utf8" },
  )
    .trim()
    .split("\n")
    .filter(Boolean);
  const refill = JSON.parse(
    await readFile("docs/doorstep-refill/reviewed-source-changes.json", "utf8"),
  );
  const acceptance = JSON.parse(
    await readFile(
      "docs/assignment-acceptance/reviewed-source-changes.json",
      "utf8",
    ),
  );
  const loadSummary = JSON.parse(
    await readFile(
      "docs/driver-load-summary/reviewed-source-changes.json",
      "utf8",
    ),
  );
  const seamless=JSON.parse(await readFile("docs/seamless-ordering/reviewed-source-changes.json","utf8"));
  const iosJourney = JSON.parse(await readFile("docs/ios-driver-journey/reviewed-source.json", "utf8"));
  const readiness = JSON.parse(await readFile("docs/driver-load-readiness/reviewed-source.json", "utf8"));
  const corrected = Object.keys(refill.files).filter((f) =>
    f.startsWith("apps/mobile/"),
  );
  const signedContinuation=JSON.parse(await readFile("docs/ios-testflight-refresh-20261129/source-changes.json","utf8"));
  const signedBuild=JSON.parse(await readFile("docs/ios-testflight-refresh-20261129/build.json","utf8"));
  const expected = [
    ...signedContinuation.changedApplicationPaths,
    ...Object.keys(r.files),
    ...Object.keys(r.additions),
    ...corrected,
    ...Object.keys(acceptance.mobileFiles),
    ...Object.keys(loadSummary.additions),
    ...Object.keys(seamless.files),
    ...Object.keys(seamless.additions),
    ...Object.keys(iosJourney.files),
    ...Object.keys(readiness.files),
  ].filter((f) => f.startsWith("apps/mobile/"));
  const gps=JSON.parse(await readFile('docs/daily-driver-location-fix-20261129/source-changes.json','utf8'));
  const gpsNative=Object.keys(gps.sourceFiles).filter(f=>f.startsWith('apps/mobile/'));
  for(const f of gpsNative) await reviewedDailyGPSSourceHash(f,gps.sourceFiles[f].before);
  expected.push(...gpsNative);
  const daily=JSON.parse(await readFile("docs/daily-fulfilment-20261129/source-changes.json","utf8"));
  expected.push(...Object.keys(daily.sourceFiles).filter(f=>f.startsWith("apps/mobile/")));
  // Source-only refund wording was explicitly authorised on 2 December.
  // Its immutable predecessor/after seal is checked by the current-source chain.
  const localCompletion=JSON.parse(await readFile("docs/completion-local-20261202/source-changes.json","utf8"));
  expected.push(...Object.keys(localCompletion.sourceFiles).filter(f=>f.startsWith("apps/mobile/")));
  const offline=JSON.parse(await readFile("docs/offline-local-20261202/source-changes.json","utf8"));
  expected.push(...Object.keys(offline.sourceFiles).filter(f=>f.startsWith("apps/mobile/")));
  const passwordConfirmation=JSON.parse(await readFile("docs/password-confirmation-20261203/source-changes.json","utf8"));
  expected.push(...Object.keys(passwordConfirmation.sourceFiles).filter(f=>f.startsWith("apps/mobile/")));
  const forms=JSON.parse(await readFile("docs/forms-required-only-20261203/source-changes.json","utf8"));
  expected.push(...Object.keys(forms.sourceFiles).filter(f=>f.startsWith("apps/mobile/")));
  const colourScope=JSON.parse(await readFile("docs/design-system/source-changes.json","utf8"));
  expected.push(...Object.keys(colourScope.sourceFiles).filter(f=>f.startsWith("apps/mobile/")));
  const colourCi=JSON.parse(await readFile("docs/design-system/web-release-20261217/ci-repair-source.json","utf8"));
  expected.push(...Object.keys(colourCi.newFiles).filter(f=>f.startsWith("apps/mobile/")));
  const uniqueExpected = [...new Set(expected)].sort();
  assert.deepEqual(
    [...new Set([...diff, ...untracked])].sort(),
    uniqueExpected,
    "only approved native auth/refill/acceptance files may change",
  );
  for (const f of uniqueExpected) {
    if(colourCi.newFiles[f]){assert.equal(digest(await readFile(f)),await reviewedColourCiRepairSourceHash(f,null),f+" exact approved colour plugin");continue;}
    if(offline.sourceFiles[f]?.before===null){await reviewedOfflineLocalSourceHash(f,null);continue;}
    if(daily.sourceFiles[f]?.before===null){await reviewedDailyFulfilmentSourceHash(f,null);continue;}
    const signedHash=digest(execFileSync('git',['show',signedBuild.gitCommitHash+':'+f],{maxBuffer:32*1024*1024}));
    assert.equal(digest(await readFile(f)),await reviewedCurrentSourceHash(f,signedHash),f+' exact approved signed-build and later source continuation');
  }
}
