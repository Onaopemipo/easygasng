# Native source remedies without a mobile build

User authorised source fixes for native pressed-button contrast and maximum-text clipping, source checks, traceability update and push. **No mobile application build/export/OTA, install, device setting change or web deployment occurred.** Existing web deployment and production NO-GO are unchanged.

[Updated original COL16 matrix](../../traceability/global-colours-20261216-rtm.md) · [Approved scope](plan.json) · [Exact native/test source manifest](source-changes.json)

## Source changes

`apps/mobile/MobileNextUI.tsx` keeps enabled button opacity at1. Primary pressed feedback uses the existing `actionPressed` token; secondary pressed feedback uses `surfaceSecondary`. Disabled semantics/opacity, touch minimums, labels and action callbacks are preserved. Eight enabled rest/pressed models pass4.5:1 in both themes; the two formerly failing primary pressed models now measure **8.149:1 Light /9.142:1 Dark**. These are computed source models, not device measurements.

Tab labels and the shared My Account/page header no longer impose a one-line limit. Font scaling is unrestricted. AtfontScale1.5 and above, tabs wrap across intrinsic-height rows; the ordinary one-row tab layout remains. Header text can wrap while the back/work controls retain44px minimums and resist shrinking. Source-host cases cover320/390/768 widths,1.5/2/3.2 font scales, both themes and both customer/business tab sets. Node hosts do not perform native glyph layout or prove landscape content space.

All business callbacks/API/storage, canonical palette/imagery, other native application files and all web/environment/workflow inputs remain unchanged. All347 authoritative business/backend/database file hashes match. [Preservation](evidence/preservation.json)

## Executed checks

- **95/95 source/regression checks pass**,0 failures/skips/cancellations. Actual TSX state contracts, button contrast, navigation callbacks, maximum-text configuration, native edge/navigation regressions, canonical colours, matrix validation and historical archive/authority proofs. [Executed cases and hashed raw log](evidence/source-checks.json)
- Native **`tsc --noEmit` passes**, and **4/4 dependency checks pass**. No app bundle or binary was generated. Node/esbuild emits only disposable host-test fixtures. [Types](evidence/native-types.json) · [Dependencies](evidence/dependencies.json)
- The exact7-input native/test continuation preserves every prior source seal and **132 original guard/test assertions**. Git-bound reviewers reject unknown hashes, source/reviewer edits, forged manifests, same-size/restored-time/bytes changes and atomic replacement. The earlier colour-only structural assertions still verify their exact predecessor; separate current-source checks verify only the newly approved native style boundaries and unchanged handlers. [Assertion preservation](evidence/assertions-preserved.json)

The original source fails4 of the new6 source cases;2 pass. An initial new fixture missing TextInput and a later older mock missing useWindowDimensions were rejected; neither is a product failure or current pass. Both fixtures were corrected without dropping assertions. [Before source](evidence/before-source.json) · [Rejected fixture](evidence/initial-fixture-error.json) · [Rejected local run](evidence/rejected-source-6d5a85ec.json)

## Acceptance still open

**COL16-09/12:** actual installed pressed-button/state/keyboard/role acceptance remains open. **COL16-13:** installed maximum-text glyph/available-space checks, portrait/landscape, focus and TalkBack/native keyboard traversal remain open. The retained installed artifacts still contain the old code; these source fixes need a separately authorised future mobile release for installed acceptance. Spoken VoiceOver remains explicitly deferred.

**COL16-23:** updated installed screenshots/workflows, other native/overlay/physical/pre-paint and external-provider/payment/map acceptance remain open. Source-host tests are not device acceptance or whole-app AA certification.

All25 original requirements and gates remain included: **18 verified,7 partial,0 excluded**. Only four applicable partial rows/gates are updated; the other21 rows/gates remain semantically identical to the predecessor. Historical failed evidence is retained. Operational production **NO-GO** is unchanged.

## Push and CI

The native source remedies and current historical source binding pass95/95 local checks. TypeScript and4 dependency-contract checks pass; full CI is not represented as green. CI237 atsource6230cf26 is retained as rejected/cancelled after two shared-font-scale fixture failures, three historical zero-native-diff scope failures and the pre-existing native dependency audit failure. The fixture and scope failures are corrected in the current source; old failed/cancelled jobs are never credited as acceptance. [Rejected run and all17 job dispositions](ci/ci-51202863983.json)

**Known audit blocker:** the unchanged `react-native-svg → css-select → domutils@3.2.2` chain reports3 high findings. The [reviewed upstream advisory](https://github.com/advisories/GHSA-42h4-gpjh-8xhf) identifies4.1.0 as patched and no3.x fix. A major dependency transition requires compatibility work; no forced downgrade, audit exemption, threshold or SDK change was applied. [Local reproduction and dependency tree](evidence/native-audit.json)

The current implementation is source-only. No mobile binary/export/OTA, install or web deployment occurred. Pushed source:`4a2f453613178106f5e5b1b49b02b327ce91b9b1` on`codex/native-source-remedies-20261222`. [CI238 recheck](https://github.com/Onaopemipo/easygasng/actions/runs/51205730952) is `in_progress` at the recorded checkpoint; full CI is not accepted. [All17-job denominator and actual observed states](ci/ci-51205730952-snapshot.json). Installed acceptance and all25 original requirements/gates are retained as described above; operational production NO-GO is unchanged.
