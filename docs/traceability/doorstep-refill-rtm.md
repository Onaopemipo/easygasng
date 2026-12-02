# Doorstep tanker-refill correction traceability

**Scope amendment, 25 November2026:** [PPAY-01–08](phone-order-payments-rtm.md) supersedes phone-order COD and immediate unpaid-extra assignment. All phone orders require confirmed profile/address and verified prepayment; same-visit zero delivery fee/original driver remain. This historical matrix, IDs, evidence and wider holds are retained; self-service COD is unchanged.
25 November2026. Approved flow: customer order→driver and tanker→requested gas supplied at address→photo→complete. No customer-cylinder registration or inspection prerequisite. [Operator guide](../user-manual/doorstep-gas-refills.md) · [JSON source](doorstep-refill-rtm.json).

**Coverage:**7/8 requirements and gates verified;1partial(DRF-06 native-device walkthrough);0excluded. All8 remain in scope. Existing commercial production NO-GO, actual-import/retain-all and unrelated provider/device/binary holds remain.

**Release:**[existing demo](https://easygas-client-demo.vercel.app), READY `dpl_GBXbcfUUcSWzEYsU2cnpGoCVWAUy`;463/463 uploaded file hashes matched. No migration; schema082.1311 full regressions before the final help-copy correction;15 targeted checks/build/types after the one-file wording change. Hosted checks made no business writes.

| ID | Requirement | Gate | Status |
| --- | --- | --- | --- |
| DRF-01 | Use customer call/order, driver/tanker assignment, doorstep dispensing, photo and completion as the canonical bulk refill workflow | DRF-G01 | VERIFIED_COMPLETE |
| DRF-02 | Remove customer-cylinder registration, serial and pre-dispatch inspection/fill-allowance prerequisites for bulk refills, preserving historical records and separately sold cylinder stock | DRF-G02 | VERIFIED_COMPLETE |
| DRF-03 | Retain genuine tank load acknowledgement, assigned trip/driver/branch, current metering, exact requested quantity, stock conservation and trip reconciliation | DRF-G03 | VERIFIED_COMPLETE |
| DRF-04 | Complete pure gas refills with owned current-visit photo and actual dispense; no customer OTP, no stale/foreign/missing photo or completion replay duplication | DRF-G04 | VERIFIED_COMPLETE |
| DRF-05 | Allow approved COD dispensing and actual driver collection with later independent finance reconciliation; retain prepaid, refund, duplicate collection and corrected-obligation checks | DRF-G05 | VERIFIED_COMPLETE |
| DRF-06 | Provide consistent simple web/native driver and admin screens with no refill cylinder-registry instruction and no unconfirmed/offline success | DRF-G06 | PARTIAL |
| DRF-07 | Verify connected positive/negative/race journeys and update manual/affected traceability scope changes honestly | DRF-G07 | VERIFIED_COMPLETE |
| DRF-08 | Publish only this approved correction to existing demo, verify hosted source/roles/reads/UI and preserve unrelated work, commercial NO-GO and native binary holds | DRF-G08 | VERIFIED_COMPLETE |

## DRF-01 — VERIFIED_COMPLETE

Canonical customer order→driver/tanker→actual doorstep mass→fresh photo→completion passes connected COD and same-visit tests. Corrected web/backend published to existing demo.

- Implementation: `apps/web/lib/operations.ts`, `apps/web/lib/driver-workspace.ts`, `apps/web/components/driver-delivery-controls.tsx`, `apps/mobile/DriverWorkspace.tsx`
- Authoritative data: Canonical orders/order_gas_lines, driver trips, bulk LPG allocations/load/meter/events, delivery attempts/private photos and payment/cash ledgers.
- Security: Assigned driver/branch and active trip, genuine acknowledged mass/metrology, current private photo, strict/idempotent writes; independent finance after actual COD; no fabricated cylinder records.
- Executed tests: DRF-JOURNEY, DRF-EXTRA; PASS —1311/1311 full regressions,0failed,0skipped before final help-copy edit;15/15 targeted checks plus build/types after it; PostgreSQL concurrency and hosted checks pass. Device acceptance is not claimed.
- Evidence: [full suite](../doorstep-refill/evidence/full-suite.txt), [final copy checks](../doorstep-refill/evidence/final-copy-regression.txt), [stock race](../doorstep-refill/evidence/postgres-stock-race.txt), [hosted checks](../doorstep-refill/evidence/stable-final-hosted.txt), [release proof](../doorstep-refill/evidence/release-verification.json).
- Outstanding: None for this bounded software/web-demo requirement. Wider physical operations, live providers, production NO-GO and native/device holds remain separate.

## DRF-02 — VERIFIED_COMPLETE

No new customer-cylinder rows or inspections required; actual live order no longer offers Inspect6kg. Historical customer records remain; separately sold empty-cylinder serial controls still pass.

- Implementation: `apps/web/lib/gas-delivery.ts`, `apps/web/lib/dispatch-centre.ts`, `apps/web/components/admin-order-details.tsx`, `apps/web/components/gas-delivery-admin.tsx`
- Authoritative data: Canonical orders/order_gas_lines, driver trips, bulk LPG allocations/load/meter/events, delivery attempts/private photos and payment/cash ledgers.
- Security: Assigned driver/branch and active trip, genuine acknowledged mass/metrology, current private photo, strict/idempotent writes; independent finance after actual COD; no fabricated cylinder records.
- Executed tests: DRF-JOURNEY, DLPG-04, VISIT-SERIAL; PASS —1311/1311 full regressions,0failed,0skipped before final help-copy edit;15/15 targeted checks plus build/types after it; PostgreSQL concurrency and hosted checks pass. Device acceptance is not claimed.
- Evidence: [full suite](../doorstep-refill/evidence/full-suite.txt), [final copy checks](../doorstep-refill/evidence/final-copy-regression.txt), [stock race](../doorstep-refill/evidence/postgres-stock-race.txt), [hosted checks](../doorstep-refill/evidence/stable-final-hosted.txt), [release proof](../doorstep-refill/evidence/release-verification.json).
- Outstanding: None for this bounded software/web-demo requirement. Wider physical operations, live providers, production NO-GO and native/device holds remain separate.

## DRF-03 — VERIFIED_COMPLETE

Preloaded tank stock is offered and reserved once, assignment transfers a depot reservation without duplication, competing independent PostgreSQL connections cannot oversell, actual dispensing/return/independent reconciliation gates trip end.

- Implementation: `apps/web/lib/tanker-orders.ts`, `apps/web/lib/operations.ts`, `apps/web/lib/fleet-constraints.ts`, `apps/web/lib/order-tracking.ts`, `apps/web/lib/bulk-lpg.ts`
- Authoritative data: Canonical orders/order_gas_lines, driver trips, bulk LPG allocations/load/meter/events, delivery attempts/private photos and payment/cash ledgers.
- Security: Assigned driver/branch and active trip, genuine acknowledged mass/metrology, current private photo, strict/idempotent writes; independent finance after actual COD; no fabricated cylinder records.
- Executed tests: DRF-JOURNEY, DRF-TANK, DRF-TANK-DEPOT, DRF-PG; PASS —1311/1311 full regressions,0failed,0skipped before final help-copy edit;15/15 targeted checks plus build/types after it; PostgreSQL concurrency and hosted checks pass. Device acceptance is not claimed.
- Evidence: [full suite](../doorstep-refill/evidence/full-suite.txt), [final copy checks](../doorstep-refill/evidence/final-copy-regression.txt), [stock race](../doorstep-refill/evidence/postgres-stock-race.txt), [hosted checks](../doorstep-refill/evidence/stable-final-hosted.txt), [release proof](../doorstep-refill/evidence/release-verification.json).
- Outstanding: None for this bounded software/web-demo requirement. Wider physical operations, live providers, production NO-GO and native/device holds remain separate.

## DRF-04 — VERIFIED_COMPLETE

Pure gas completes with exact dispensing and own retained current-visit photo without OTP; missing/pre-fill/expired/foreign proof denied. Exact-operation replay creates one completion/cash record; product code field retained.

- Implementation: `apps/web/lib/refill-fulfilment.ts`, `apps/web/lib/delivery.ts`, `apps/web/lib/driver-workspace.ts`, `apps/web/components/driver-delivery-controls.tsx`
- Authoritative data: Canonical orders/order_gas_lines, driver trips, bulk LPG allocations/load/meter/events, delivery attempts/private photos and payment/cash ledgers.
- Security: Assigned driver/branch and active trip, genuine acknowledged mass/metrology, current private photo, strict/idempotent writes; independent finance after actual COD; no fabricated cylinder records.
- Executed tests: DRF-JOURNEY, DRF-NEG, DRF-UI; PASS —1311/1311 full regressions,0failed,0skipped before final help-copy edit;15/15 targeted checks plus build/types after it; PostgreSQL concurrency and hosted checks pass. Device acceptance is not claimed.
- Evidence: [full suite](../doorstep-refill/evidence/full-suite.txt), [final copy checks](../doorstep-refill/evidence/final-copy-regression.txt), [stock race](../doorstep-refill/evidence/postgres-stock-race.txt), [hosted checks](../doorstep-refill/evidence/stable-final-hosted.txt), [release proof](../doorstep-refill/evidence/release-verification.json).
- Outstanding: None for this bounded software/web-demo requirement. Wider physical operations, live providers, production NO-GO and native/device holds remain separate.

## DRF-05 — VERIFIED_COMPLETE

Approved COD permits dispense, actual full cash recorded at delivery, independent finance later. Revoked COD/unverified prepaid/partial payment/refund/duplicate principal/corrected-invoice controls and legacy supplementary settlement regressions pass.

- Implementation: `apps/web/lib/bulk-lpg.ts`, `apps/web/lib/delivery.ts`, `apps/web/lib/driver-workspace.ts`, `apps/web/lib/order-tracking.ts`
- Authoritative data: Canonical orders/order_gas_lines, driver trips, bulk LPG allocations/load/meter/events, delivery attempts/private photos and payment/cash ledgers.
- Security: Assigned driver/branch and active trip, genuine acknowledged mass/metrology, current private photo, strict/idempotent writes; independent finance after actual COD; no fabricated cylinder records.
- Executed tests: DRF-JOURNEY, DRF-NEG, BULK-05, DOOR-01; PASS —1311/1311 full regressions,0failed,0skipped before final help-copy edit;15/15 targeted checks plus build/types after it; PostgreSQL concurrency and hosted checks pass. Device acceptance is not claimed.
- Evidence: [full suite](../doorstep-refill/evidence/full-suite.txt), [final copy checks](../doorstep-refill/evidence/final-copy-regression.txt), [stock race](../doorstep-refill/evidence/postgres-stock-race.txt), [hosted checks](../doorstep-refill/evidence/stable-final-hosted.txt), [release proof](../doorstep-refill/evidence/release-verification.json).
- Outstanding: None for this bounded software/web-demo requirement. Wider physical operations, live providers, production NO-GO and native/device holds remain separate.

## DRF-06 — PARTIAL

Actual web component and exact native source hash checks pass. DriverWorkspace source bundles locally with external packages/assets; this is not native type/render/device acceptance. Revised native preview/device refill walkthrough has not been executed in this phase; no signed mobile binary produced.

- Implementation: `apps/mobile/BulkLPG.tsx`, `apps/mobile/DriverWorkspace.tsx`, `apps/web/components/driver-lpg-controls.tsx`, `apps/web/components/driver-delivery-controls.tsx`, `packages/business-rules/src/refill-workflow.ts`
- Authoritative data: Canonical orders/order_gas_lines, driver trips, bulk LPG allocations/load/meter/events, delivery attempts/private photos and payment/cash ledgers.
- Security: Assigned driver/branch and active trip, genuine acknowledged mass/metrology, current private photo, strict/idempotent writes; independent finance after actual COD; no fabricated cylinder records.
- Executed tests: DRF-UI, DRF-SOURCE; PASS —1311/1311 full regressions,0failed,0skipped before final help-copy edit;15/15 targeted checks plus build/types after it; PostgreSQL concurrency and hosted checks pass. Device acceptance is not claimed.
- Evidence: [full suite](../doorstep-refill/evidence/full-suite.txt), [final copy checks](../doorstep-refill/evidence/final-copy-regression.txt), [stock race](../doorstep-refill/evidence/postgres-stock-race.txt), [hosted checks](../doorstep-refill/evidence/stable-final-hosted.txt), [release proof](../doorstep-refill/evidence/release-verification.json).
- Outstanding: Execute revised native preview/device refill journey; distribute a signed binary only in a separately authorised release.

## DRF-07 — VERIFIED_COMPLETE

Connected positive/negative journeys, independent PostgreSQL stock race,1311 full regressions,15 final-copy/source/component/assignment checks, build/types and RTM validation. Active manuals corrected; stable historical IDs and proofs retained with explicit scope amendments.

- Implementation: `docs/user-manual/doorstep-gas-refills.md`, `docs/user-manual/dispatch-setup.md`, `docs/user-manual/order-to-delivery.md`, `docs/user-manual/same-visit-orders.md`, `docs/user-manual/owner-settings-complete.md`, `docs/doorstep-refill/reviewed-source-changes.json`
- Authoritative data: Canonical orders/order_gas_lines, driver trips, bulk LPG allocations/load/meter/events, delivery attempts/private photos and payment/cash ledgers.
- Security: Assigned driver/branch and active trip, genuine acknowledged mass/metrology, current private photo, strict/idempotent writes; independent finance after actual COD; no fabricated cylinder records.
- Executed tests: DRF-JOURNEY, DRF-PG, DRF-SOURCE; PASS —1311/1311 full regressions,0failed,0skipped before final help-copy edit;15/15 targeted checks plus build/types after it; PostgreSQL concurrency and hosted checks pass. Device acceptance is not claimed.
- Evidence: [full suite](../doorstep-refill/evidence/full-suite.txt), [final copy checks](../doorstep-refill/evidence/final-copy-regression.txt), [stock race](../doorstep-refill/evidence/postgres-stock-race.txt), [hosted checks](../doorstep-refill/evidence/stable-final-hosted.txt), [release proof](../doorstep-refill/evidence/release-verification.json).
- Outstanding: None for this bounded software/web-demo requirement. Wider physical operations, live providers, production NO-GO and native/device holds remain separate.

## DRF-08 — VERIFIED_COMPLETE

Existing demo promoted to READY dpl_GBXbcfUUcSWzEYsU2cnpGoCVWAUy. Actual463-file archive verified; only help copy differs from fully-tested first candidate. Hosted roles/read/preservation and actual owner assignment UI pass. No schema/data migration or mobile binary; QA sessions cleaned up.

- Implementation: `scripts/verify-doorstep-refill-hosted.mjs`, `docs/doorstep-refill/evidence/release-source-isolation.json`, `docs/doorstep-refill/evidence/remote-source-verification.json`
- Authoritative data: Canonical orders/order_gas_lines, driver trips, bulk LPG allocations/load/meter/events, delivery attempts/private photos and payment/cash ledgers.
- Security: Assigned driver/branch and active trip, genuine acknowledged mass/metrology, current private photo, strict/idempotent writes; independent finance after actual COD; no fabricated cylinder records.
- Executed tests: DRF-SOURCE; PASS —1311/1311 full regressions,0failed,0skipped before final help-copy edit;15/15 targeted checks plus build/types after it; PostgreSQL concurrency and hosted checks pass. Device acceptance is not claimed.
- Evidence: [full suite](../doorstep-refill/evidence/full-suite.txt), [final copy checks](../doorstep-refill/evidence/final-copy-regression.txt), [stock race](../doorstep-refill/evidence/postgres-stock-race.txt), [hosted checks](../doorstep-refill/evidence/stable-final-hosted.txt), [release proof](../doorstep-refill/evidence/release-verification.json).
- Outstanding: None for this bounded software/web-demo requirement. Wider physical operations, live providers, production NO-GO and native/device holds remain separate.

## Scope amendment and retained decisions

DRF-02 explicitly supersedes earlier VISIT-01/VISIT-04 assumptions that the business registers/inspects customer refill cylinders. Historical test evidence remains dated proof. Current pure gas uses acknowledged tanker stock and actual mass/photo, no OTP. Approved branch COD is collected at delivery and independently reconciled later. Separate cylinder-product controls and historical financial/supplementary obligations remain. No requirement or failed/device gate is silently removed.
