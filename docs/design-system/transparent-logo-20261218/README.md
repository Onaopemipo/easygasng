# Transparent logos on coloured web surfaces

The correction is pushed and deployed to the [existing EasyGas synthetic demo](https://easygas-client-demo.vercel.app). White logo backplates are removed. Fixed forest navigation and footers use the transparent white inverse wordmark; dark public, account-access and introduction surfaces use the same inverse treatment. Light surfaces retain the original brand colours.

The original artwork already had alpha transparency. Only three logo-specific background/filter rules were appended to `apps/web/app/colours.css`. The three original image assets, logo dimensions, accessible names, home links, event handlers, all native files and 347 backend/business/database pins remain unchanged. This user request supersedes only the earlier web logo backplate/no-filter presentation decision.

## Executed verification

- [Focused checks](evidence/ci-repair-focused.txt): 21 passed.
- [Exact-source and tamper checks](evidence/source-preservation.json): 7 passed, including forged manifests, same-size edits with restored modification times and atomic file replacement.
- [Local observations](evidence/local-browser.json): 17 accepted logo contexts. Three initial local page-state captures with a task database endpoint error were rejected; the endpoint was restored before accepted observations.
- [Live observations](release/live-browser.json): 18 distinct loaded-logo contexts, including public header/footer, sign-in, staff/customer full and compact navigation, normal 390px drawers, and introduction at desktop/phone widths in both themes. Actual captures and their hashes support the observations. A first customer capture was replaced after its dashboard settled; an incomplete in-memory aggregate is excluded, with the complete evidence transcribed from the actual executed observations and captures.
- [Final matrix consistency checks](release/final-matrix-check.txt): 3 passed.
- [Full CI](https://github.com/Onaopemipo/easygasng/actions/runs/50451883163): 1,760 passed, zero failures/skips; all 17 jobs succeeded, including web builds/types/audits and native compatibility. Mobile export was skipped.
- [Candidate](release/candidate-hosted.json) and [stable](release/stable-hosted.json) hosted checks: 5 passed each, covering existing six-role access/denials, canonical reads, malformed-order rejection and unchanged business hashes. No business actions were submitted.
- [Session cleanup](release/cleanup-hosted.json): all six verifier-owned session tokens independently confirmed unusable; local references cleared. The original strict cleanup encountered an already-invalid token and is retained in [first-attempt evidence](release/cleanup-hosted-first-attempt.json). Only owned sessions were checked. Both browser QA accounts signed out, theme restored to Light and viewport override reset.

## Release and source continuity

Application source: `33f23f298f82a73f9d1965d70d829c6b76467b66`. Final green CI source: `a5df0079216975d809fac6f9eb1551f4964a3b5c`. The latter changes operator verification and documentation only. [All 570 remotely uploaded files](release/deployed-source.json) match the application source; [all current and CI application bytes also match](release/operator-repair-equivalence.json), with [final post-evidence equivalence](release/final-source-equivalence.json).

[Stable deployment](release/stable-deployment.json): `dpl_BHLbdCVZJEpMhWQ2J3u9VGgvP58V`, READY. It was promoted only after complete CI success. Rollback remains `dpl_AFZdoqS5jvaAx4nteNtagfybAyFt`. The deployment uses the existing synthetic demo project and configuration; no schema, provider or native rollout occurred.

The [first CI run](release/ci-50359036258-cancelled.json) reached its 60-minute limit in two workers after 15 successful jobs. A leaf source verifier repeatedly scheduled file reads during historical audits. The [operator-only correction](release/ci-timeout-repair.json) reuses a content hash only while inode/device, size and nanosecond change/modification timestamps agree, and rehashes changed files. Every historical seal and source assertion remains intact. The complete repaired workflow then succeeded. A local source probe that overlapped a deliberate tamper test is excluded as invalid concurrent-mutation evidence.

## Retained acceptance gap

[WLOGO-01 and WLOGO-03 are verified; WLOGO-02 remains partial](../../traceability/web-transparent-logo-rtm.md): **2 verified / 1 partial / 3 retained; zero excluded**. The pre-existing staff navigation edge case remains: collapse the desktop sidebar, resize to 390px and open the phone drawer. Its unchanged 76px compact width clips navigation and hides the full wordmark. Normal expanded phone drawers and compact desktop icons pass. This logo correction does not alter widths or certify every route/role/state.

The broader [COL16 matrix](../../traceability/global-colours-20261216-rtm.md) remains **18 verified / 7 partial / 25 retained; zero excluded**. All earlier responsive, native text, accessibility, spoken VoiceOver and operational production NO-GO decisions remain. No new mobile build, bundle export or install was performed. SmartInvoice and unrelated work remain untouched.

## 19 December sidebar follow-up

The then-open WLOGO-02 compact-desktop→phone drawer defect is now resolved by the separately authorised [sidebar repair](../sidebar-resize-20261219/README.md). The current [WLOGO matrix](../../traceability/web-transparent-logo-rtm.md) records3/3 bounded gates verified. All earlier release evidence above is preserved as historical evidence. Seven broader COL16 partials and operational production NO-GO remain; no new mobile build/export.
