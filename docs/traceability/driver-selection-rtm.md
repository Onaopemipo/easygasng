# Driver-selection repair traceability

Updated 2026-11-25. All3requirements retained: 3verified, 0partial,0excluded.

Draft driver choice may precede shared order preparation. Final assignment still requires authoritative combined readiness. [Implementation](../driver-selection/README.md) · [Operating guide](../user-manual/driver-assignment.md) · [Machine matrix](driver-selection-rtm.json).

| ID | Requirement | Gate | Status |
| --- | --- | --- | --- |
| DSEL-01 | Allow selecting a driver whose own readiness is true even when shared order preparation is incomplete; keep final assignment blocked and preserve server authority. | DSEL-G01 | VERIFIED |
| DSEL-02 | Make the radio, full card hit area, selected state, keyboard focus and blocked/release-disabled states clearly visible in Orders and Dispatch. | DSEL-G02 | VERIFIED |
| DSEL-03 | Verify actual pointer/keyboard/responsive UI and submission guards; publish isolated changes to existing demo, update manual/traceability, preserve business data and unrelated work. | DSEL-G03 | VERIFIED |

## DSEL-01 — VERIFIED

Allow selecting a driver whose own readiness is true even when shared order preparation is incomplete; keep final assignment blocked and preserve server authority.

**Implementation:** [apps/web/components/driver-assignment.tsx](../../apps/web/components/driver-assignment.tsx), [apps/web/app/product-ui.css](../../apps/web/app/product-ui.css).

**Authority:** Existing dispatch.candidates driverReady versus combined ready and orderReadiness; no new data or readiness override.

**Security:** Only local selection is relaxed; current release/driver/loading gates and all server payment/address/stock/custody/vehicle checks remain.

**Executed tests:** DSEL-CHOICE, DSEL-GUARD, DASSIGN-NEG; [tests/driver-selection.test.ts](../../tests/driver-selection.test.ts), [tests/driver-assignment.test.ts](../../tests/driver-assignment.test.ts), [tests/dispatch-setup-components.test.ts](../../tests/dispatch-setup-components.test.ts), [tests/same-visit-components.test.ts](../../tests/same-visit-components.test.ts).

**Negative coverage:** Combined order readiness remains required for submit; Blocked/unknown drivers and disabled release/global/loading state cannot select; Missing actual coverage still rejected by real server; Altered historical source hash rejected.

**Gate/status reason:** Actual pointer/keyboard/narrow Orders UI and connected guard tests pass. Local choice is now available without bypassing submission.

**Outstanding:** Original production/provider/native/physical holds remain separate.

**Evidence:** [docs/driver-selection/evidence/acceptance.txt](../../docs/driver-selection/evidence/acceptance.txt), [docs/driver-selection/evidence/source-checks.txt](../../docs/driver-selection/evidence/source-checks.txt), [docs/driver-selection/evidence/local-browser.json](../../docs/driver-selection/evidence/local-browser.json), [docs/driver-selection/evidence/desktop-selected.jpg](../../docs/driver-selection/evidence/desktop-selected.jpg), [docs/driver-selection/evidence/phone-selected.jpg](../../docs/driver-selection/evidence/phone-selected.jpg), [docs/driver-selection/evidence/source-isolation.json](../../docs/driver-selection/evidence/source-isolation.json), [docs/driver-selection/evidence/build.txt](../../docs/driver-selection/evidence/build.txt), [docs/driver-selection/evidence/remote-source.json](../../docs/driver-selection/evidence/remote-source.json), [docs/driver-selection/evidence/candidate-hosted.json](../../docs/driver-selection/evidence/candidate-hosted.json), [docs/driver-selection/evidence/stable-hosted.json](../../docs/driver-selection/evidence/stable-hosted.json), [docs/driver-selection/evidence/cleanup-hosted.json](../../docs/driver-selection/evidence/cleanup-hosted.json), [docs/driver-selection/evidence/published-selected.jpg](../../docs/driver-selection/evidence/published-selected.jpg), [docs/driver-selection/evidence/release-verification.json](../../docs/driver-selection/evidence/release-verification.json).

## DSEL-02 — VERIFIED

Make the radio, full card hit area, selected state, keyboard focus and blocked/release-disabled states clearly visible in Orders and Dispatch.

**Implementation:** [apps/web/components/driver-assignment.tsx](../../apps/web/components/driver-assignment.tsx), [apps/web/app/product-ui.css](../../apps/web/app/product-ui.css).

**Authority:** Existing dispatch.candidates driverReady versus combined ready and orderReadiness; no new data or readiness override.

**Security:** Only local selection is relaxed; current release/driver/loading gates and all server payment/address/stock/custody/vehicle checks remain.

**Executed tests:** DSEL-CHOICE, DS-CHOICES, DSEL-B01–05; [tests/driver-selection.test.ts](../../tests/driver-selection.test.ts), [tests/driver-assignment.test.ts](../../tests/driver-assignment.test.ts), [tests/dispatch-setup-components.test.ts](../../tests/dispatch-setup-components.test.ts), [tests/same-visit-components.test.ts](../../tests/same-visit-components.test.ts).

**Negative coverage:** Combined order readiness remains required for submit; Blocked/unknown drivers and disabled release/global/loading state cannot select; Missing actual coverage still rejected by real server; Altered historical source hash rejected.

**Gate/status reason:** Actual pointer/keyboard/narrow Orders UI and connected guard tests pass. Local choice is now available without bypassing submission.

**Outstanding:** Original production/provider/native/physical holds remain separate.

**Evidence:** [docs/driver-selection/evidence/acceptance.txt](../../docs/driver-selection/evidence/acceptance.txt), [docs/driver-selection/evidence/source-checks.txt](../../docs/driver-selection/evidence/source-checks.txt), [docs/driver-selection/evidence/local-browser.json](../../docs/driver-selection/evidence/local-browser.json), [docs/driver-selection/evidence/desktop-selected.jpg](../../docs/driver-selection/evidence/desktop-selected.jpg), [docs/driver-selection/evidence/phone-selected.jpg](../../docs/driver-selection/evidence/phone-selected.jpg), [docs/driver-selection/evidence/source-isolation.json](../../docs/driver-selection/evidence/source-isolation.json), [docs/driver-selection/evidence/build.txt](../../docs/driver-selection/evidence/build.txt), [docs/driver-selection/evidence/remote-source.json](../../docs/driver-selection/evidence/remote-source.json), [docs/driver-selection/evidence/candidate-hosted.json](../../docs/driver-selection/evidence/candidate-hosted.json), [docs/driver-selection/evidence/stable-hosted.json](../../docs/driver-selection/evidence/stable-hosted.json), [docs/driver-selection/evidence/cleanup-hosted.json](../../docs/driver-selection/evidence/cleanup-hosted.json), [docs/driver-selection/evidence/published-selected.jpg](../../docs/driver-selection/evidence/published-selected.jpg), [docs/driver-selection/evidence/release-verification.json](../../docs/driver-selection/evidence/release-verification.json).

## DSEL-03 — VERIFIED

Verify actual pointer/keyboard/responsive UI and submission guards; publish isolated changes to existing demo, update manual/traceability, preserve business data and unrelated work.

**Implementation:** [apps/web/components/driver-assignment.tsx](../../apps/web/components/driver-assignment.tsx), [apps/web/app/product-ui.css](../../apps/web/app/product-ui.css).

**Authority:** Existing dispatch.candidates driverReady versus combined ready and orderReadiness; no new data or readiness override.

**Security:** Only local selection is relaxed; current release/driver/loading gates and all server payment/address/stock/custody/vehicle checks remain.

**Executed tests:** DSEL-SOURCE, PPAY-SOURCE, VISIT-SOURCE, DSEL-H-READY, DSEL-H-GUARDS, DSEL-H-PRESERVATION; [tests/driver-selection.test.ts](../../tests/driver-selection.test.ts), [tests/driver-assignment.test.ts](../../tests/driver-assignment.test.ts), [tests/dispatch-setup-components.test.ts](../../tests/dispatch-setup-components.test.ts), [tests/same-visit-components.test.ts](../../tests/same-visit-components.test.ts).

**Negative coverage:** Combined order readiness remains required for submit; Blocked/unknown drivers and disabled release/global/loading state cannot select; Missing actual coverage still rejected by real server; Altered historical source hash rejected.

**Gate/status reason:** READY472-file archive exactly verified and promoted. Only2picker/style files differ;470published backend/schema/parent submission/native files unchanged.2baseline/3candidate/3stable/1cleanupgroups, actual published26pxradio/row click/selected state and own-session sign-out pass. No assignment/coverage submitted.

**Outstanding:** No remaining bounded web-repair gate. Original commercial NO-GO, provider/live-payment, native/physical and import/retain-all holds remain separate.

**Evidence:** [docs/driver-selection/evidence/acceptance.txt](../../docs/driver-selection/evidence/acceptance.txt), [docs/driver-selection/evidence/source-checks.txt](../../docs/driver-selection/evidence/source-checks.txt), [docs/driver-selection/evidence/local-browser.json](../../docs/driver-selection/evidence/local-browser.json), [docs/driver-selection/evidence/desktop-selected.jpg](../../docs/driver-selection/evidence/desktop-selected.jpg), [docs/driver-selection/evidence/phone-selected.jpg](../../docs/driver-selection/evidence/phone-selected.jpg), [docs/driver-selection/evidence/source-isolation.json](../../docs/driver-selection/evidence/source-isolation.json), [docs/driver-selection/evidence/build.txt](../../docs/driver-selection/evidence/build.txt), [docs/driver-selection/evidence/remote-source.json](../../docs/driver-selection/evidence/remote-source.json), [docs/driver-selection/evidence/candidate-hosted.json](../../docs/driver-selection/evidence/candidate-hosted.json), [docs/driver-selection/evidence/stable-hosted.json](../../docs/driver-selection/evidence/stable-hosted.json), [docs/driver-selection/evidence/cleanup-hosted.json](../../docs/driver-selection/evidence/cleanup-hosted.json), [docs/driver-selection/evidence/published-selected.jpg](../../docs/driver-selection/evidence/published-selected.jpg), [docs/driver-selection/evidence/release-verification.json](../../docs/driver-selection/evidence/release-verification.json).

## Scope history

2026-11-25: User reports non-clickable ready drivers and faint radio in order with pending coverage. Explicit UI scope amendment: selection may precede preparation; assignment still may not. Supersedes only VISIT-PREP-UI disabled-selection expectation, not any server gate.
2026-11-25: Published READY dpl_DBJyJsCPctaE8Jd6MNiUT6cU42Vv with472remote hashes verified;2fileschanged/470unchanged.14focused and13source checks pass. Actual local pointer/Space/focus/narrow UI plus published row click pass. Live target readiness was already complete, then original order observed assigned independently; no verifier assignment, coverage or other business write.3/3requirements/gatesverified,0excluded.

Existing production NO-GO/import/retain-all, external messaging/live payment and native/physical gates retained; no business confirmation, assignment or mobile binary performed.
