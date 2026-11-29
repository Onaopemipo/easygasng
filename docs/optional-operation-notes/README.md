# Optional operational notes —25 November2026

Normal operational actions no longer require filler prose. The same exact action/status policy is used by web forms, native forms and server schemas. Omitted, empty, whitespace-only and short comments are accepted on routine paths. A supplied comment is trimmed and kept; otherwise the immutable history records the action's server-authored description, actor and timestamp. No measurements, customer consent or physical evidence are invented.

See the [field audit](field-audit.md) for every changed action and retained substantive field. Initial driver assignment differs from reassignment; normal progress differs from failed work/delivery; an accepting customer may omit a comment while a declining customer must describe the concern. Balanced cash-up accepts a blank note; a discrepancy requires its explanation. Actual mass/meter/calibration/custody/photo/payment/reconciliation and authorisation controls remain.

## Verification

[Seven targeted tests](evidence/targeted-tests.txt) exercise the real web/native forms and canonical PGlite APIs: blank/whitespace/short commentary, required non-note inputs, conditional decline notes, stale versions, roles, payment and gas-custody guards, normal technician progress/rescheduling and cash variance. [93 focused regressions](evidence/regression.txt) passed with zero failures/skips, including full synthetic dispatch, reconciliation, return and trip-end paths. The counts overlap. Web/native types and production web build pass. [13 source-preservation/security checks](evidence/source-preservation.txt) pass after continuing the previously approved native scopes and exact CUI Android-plugin normalization; historical runtime/source hashes remain intact.

The full project run is recorded separately in [full-regression.txt](evidence/full-regression.txt), with its initial failures retained and final follow-up reconciled in [verification-summary.json](evidence/verification-summary.json). Existing prototype/generated evidence may be refreshed by that suite; no hosted records are part of the test fixtures.

## Release and remaining scope

The web/API release is prepared from the480-file current hosted source, with14 approved source paths changed/added and482 resulting upload files. All original hosted source hashes matched the retained baseline. Existing unpublished authentication changes in workspace workflows.tsx are excluded: only its ActionForm note changes are applied to the hosted baseline. Workspace authentication work is preserved. No environment overrides, database migration, business configuration, custody/calibration entries or new native binary are required.

Candidate/stable checks and exact release proof are recorded under evidence. Hosted probes use nonexistent IDs and read-only state hashes, and revoke only verifier-owned sessions. They do not accept, dispatch, supply, pay, cancel or complete a real order. Actual successful blank-note mutations are verified on disposable canonical fixtures.

Native source is updated for Expo Go. Existing installed TestFlight0.1.0(5) remains unchanged; a future signed build is needed for changed native field labels/validation in that binary. Its shared server accepts optional routine comments after the demo web/API rollout. Physical-camera/signed-device acceptance remains in IOSDRV-06 and prior release matrices.

[Requirements matrix](../traceability/optional-operation-notes-rtm.md) tracks bounded source/form/backend verification separately from release acceptance. Production NO-GO, actual-import hold, retain-all, provider/physical/signed-native gates and unrelated work remain unchanged.

## Published demo acceptance

Deployment `dpl_ByyHAgSKU3j3JfmWzre9nx5bQaK9` is READY on the existing [Vercel demo](https://easygas-client-demo.vercel.app). All482 uploaded source content hashes match the isolated release. [Exact release record](evidence/release-source.json), [candidate](evidence/candidate-hosted.json) and [stable checks](evidence/stable-hosted.json) verify readiness/NO-GO, optional-note validation, retained exception/role denials and unchanged orders/bookings/inventory/ledger/fleet/LPG state. Own verifier sessions were revoked.

The actual hosted admin order EG-2026-75ADFA5D displayed **Operational note (optional)** in the Start delivery form. The final status button was not submitted; the browser session was signed out and its tab closed. [Browser result](evidence/browser-result.json), [accessibility evidence](evidence/live-optional-note.txt), [screenshot](evidence/live-optional-note.jpg). [Three saved-evidence/source checks](evidence/evidence-validation.txt) pass.

An initial unpromoted candidate failed because previously unpublished authentication imports were outside the release baseline. The corrected candidate applies only the ActionForm optional-note changes to the existing hosted workflows.tsx; authentication work remains untouched in the workspace. No failed candidate was promoted. Rollback is prior Ready `dpl_JA8aQDSH6UWRYGCookYBLZRbj8wQ` in the same demo project; keep database/settings and repeat readiness/guard/state checks after promotion. No migration or environment override was applied.

The complete-suite run exposed three verification-metadata issues: the old CUI config guard normalizes two exact Android plugin lines, the fleet-source comparison needed the optional-note continuation, and11 sensitive-guard line references moved. Full historical runtime hashes,79 stable guard IDs/functions/conditions and the previous acceptance evidence remain unchanged. All three checks and related security/source cases now pass in the13-case preservation run.

## Complete-suite reconciliation

The initial full run executed1,386 cases:1,348 passed,35 disposable-PostgreSQL cases were not enabled, and the three metadata checks described above failed. Those three defects are corrected and all13 related preservation/security cases pass. The final7 targeted cases include one additional canonical customer-consent test, and3 newly added saved-source/release checks pass. Across these executions,1,355 unique cases pass and35 remain untested; overlapping regression/follow-up counts are not added again. There are no known unresolved test failures. The raw full-run diagnostic remains unchanged rather than being relabelled a zero-failure run.

The35 local PostgreSQL cases and the existing physical/signed-native/production acceptance gates remain open and in their original denominators. PGlite fixtures establish functional transitions, not independent PostgreSQL connection/concurrency evidence. [Matrix validation](evidence/traceability.txt) passes2/2 on the final phase mappings.
