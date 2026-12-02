# Publish all pending EasyGas development — 3 December 2026

Scope: publish the accumulated reviewed source, tests, documents and evidence to the existing EasyGas client demo. The user explicitly authorized push and deployment. No new hosting resource, live provider activation, native bundle export, iOS/Android build or store submission is authorized by this phase. Existing production NO-GO, historical-import, retain-all, provider, physical safety and installed-device gates remain.

## Reviewed source

The original `codex/authentication-redesign` checkout, its HEAD/index and all 8,386 baseline files were preserved during publication. An isolated release checkout retains both original and previously accepted deployment ancestry. All 2,151 pending paths were reviewed and committed; temporary rendering scratch and an empty generated Expo configuration were excluded. No credential tokens were detected in staged text, and private `.data`, backup/key material, dependencies and native build outputs were excluded.

Application source: `7251c592704f9d6f82793988676174e210c22899`, branch `codex/release-20261203-all-changes`. Candidate: `dpl_6JGJJdKey22RPrtxYXCDfeRL3sbX`. All 546 remotely retrieved archive files match both the reviewed Git commit and the local upload plan. Evidence: [uploaded source](evidence/uploaded-source.json), [preservation](evidence/source-preservation.json).

Release corrections include resolving two schema-check imports that otherwise referenced absent upload paths, a read-only migration087 prerequisite, updated vulnerable native transitive dependencies, complete dependency-resolution assertions that tolerate npm hoisting, an updated capacity tamper-error expectation and installation of shared workspace types in native CI. Original sealed source manifests were retained; dependency changes have a separate exact transition seal. Six test-regenerated historical evidence artifacts were restored to their original bytes in the final publication tree.

## Validation

The local PostgreSQL regression run executed 1,645 cases with zero skips: 1,641 passed initially and four source checks failed. Temporary dependency links were incorrectly considered source changes, and one tamper expectation named only earlier phases. The corrected four checks passed in a 16/16 focused rerun. The original failing and disk-interrupted logs remain; neither is presented as a clean first run. Web build, web/native types and both dependency audits pass. No native bundle was exported.

Candidate API acceptance passes six cases: readiness/test-payment/NO-GO; seven roles plus anonymous denial; current driver/technician offline session metadata; denied unverified vehicle writes; paged settlement history and denied driver finance reads; unchanged canonical order/stock/ledger/vehicle/trip/policy hashes. Candidate browser sign-in is denied on its random deployment origin by the retained canonical-origin protection; stable browser acceptance is recorded separately after promotion.

GitHub clean validation, main publication and stable promotion are verified; see the [six-requirement traceability matrix](../../traceability/push-deploy-20261203-rtm.md).

## Database and preservation

An encrypted pre-change PostgreSQL archive was created and authenticated; its custom archive directory is readable. It and its private key are retained only under the ignored release directory. This does not claim an off-site recovery or restore-to-production drill.

Only reviewed migration087 was applied to the existing dedicated Neon demo. Schema moved086→087; four new tables are empty. All157 other pre-existing table digests are unchanged. The first strict preservation comparison also observed driver heartbeats and six append-only audit events. Comparing all96 users to the backup confirms only `driver_last_seen_at` changed; all other identity/credential/role/branch fields are unchanged. Original financial/stock/vehicle/order histories were not rewritten. All six read-only schema guards pass using the restricted runtime identity, including forced RLS and no delete/DDL authority. All26 Vercel environment definitions remain unchanged.

Refund execution, messaging and other provider/worker settings were not activated. Native source publication is not installed-device/offline/camera/background acceptance. The proposal and broader programme matrices retain every outstanding requirement and original denominator.

## Final published acceptance

The verified Ready candidate was promoted to [the existing stable demo](https://easygas-client-demo.vercel.app). GitHub main and the release branch retain the published source and final evidence commit. Stable API checks, desktop/390px/dark Branch setup, guarded Add gas and Admin vehicle detail/edit/registration/restore controls pass without business mutations. The verifier-owned API and browser sessions are closed after acceptance. All6 publication requirements/gates are verified; all larger production/native/provider/physical/import/retain-all denominators remain.
