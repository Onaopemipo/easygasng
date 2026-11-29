# Phone-order payment requirements traceability

Updated 2026-11-25. Stable **PPAY-01–08**; all8requirements/gates retained. Coverage: **6 verified, 2 partial, 0 excluded**. Partial/blocked/unexecuted operational gates remain in the denominator; no route-only completion.

Approved scope: every phone order requires confirmed basic profile/address and provider-verified prepayment before assignment. Same-visit extras retain zero additional delivery fee and the original valid driver/trip. Earlier phone-COD/immediate-extra-assignment assumptions are explicitly superseded; self-service COD, original production NO-GO/import/retain-all and prior native/physical gates remain.

[Current operating guide](../user-manual/phone-order-payments.md) · [Implementation and limits](../phone-order-payments/README.md) · [Machine matrix](phone-order-payments-rtm.json).

| ID | Approved requirement | Status | Gate |
| --- | --- | --- | --- |
| PPAY-01 | Record phone orders explicitly and create an order-specific payment link on the customer profile, preserving staff attribution and repeat safety | VERIFIED | PPAY-G01 |
| PPAY-02 | First-time customer confirms basic contact/profile and complete delivery address before payment; never grants account-wide access from a payment link | VERIFIED | PPAY-G02 |
| PPAY-03 | Existing and new customers use a private bounded link without mandatory prior app login, scoped to exactly their order and current balance | VERIFIED | PPAY-G03 |
| PPAY-04 | Support explicit email or WhatsApp link delivery and honest queued/sent/unavailable states through existing encrypted messaging, consent and provider controls | PARTIAL | PPAY-G04 |
| PPAY-05 | Verify payment server-side, confirm the phone order once, deny unpaid dispatch and preserve existing ledger/idempotency/refund/invoice controls | PARTIAL | PPAY-G05 |
| PPAY-06 | Require verified prepayment for every phone order including same-visit extras; keep zero additional delivery fee, original driver/trip and corrected doorstep dispense/photo checks | VERIFIED | PPAY-G06 |
| PPAY-07 | Provide connected staff/customer UI, positive/negative/concurrent tests, current manuals and stable traceability with no dropped holds | VERIFIED | PPAY-G07 |
| PPAY-08 | Publish reviewed changes only to existing demo after schema/runtime/source/hosted checks, preserve unrelated work and no real customer messages/payments or mobile binaries | VERIFIED | PPAY-G08 |

## PPAY-01 — VERIFIED

Record phone orders explicitly and create an order-specific payment link on the customer profile, preserving staff attribution and repeat safety

**Files:** [apps/web/lib/assisted-ordering.ts](../../apps/web/lib/assisted-ordering.ts), [apps/web/lib/operations.ts](../../apps/web/lib/operations.ts), [apps/web/lib/phone-order-payments.ts](../../apps/web/lib/phone-order-payments.ts), [apps/web/lib/customer-management.ts](../../apps/web/lib/customer-management.ts), [apps/web/components/assisted-order.tsx](../../apps/web/components/assisted-order.tsx), [apps/web/components/customer-management.tsx](../../apps/web/components/customer-management.tsx), [database/migrations/083_phone_order_payments.sql](../../database/migrations/083_phone_order_payments.sql).

**Authority:** orders.order_source/assisted_by/assisted_reason; users public_customer_id; encrypted phone_order_payment_links; existing branch prices and reservations.

**Controls:** Canonical branch/role/orders.manage privilege; immutable staff attribution; idempotent order and link creation; no wallet/rewards spending.

**Tests:** PPAY-JOURNEY, PPAY-LEGACY, PM-T09, PM-T10; [tests/phone-order-payments.test.ts](../../tests/phone-order-payments.test.ts), [tests/phone-order-payments-postgres.test.ts](../../tests/phone-order-payments-postgres.test.ts), [tests/phone-order-migration.test.ts](../../tests/phone-order-migration.test.ts), [tests/phone-order-payment-components.test.ts](../../tests/phone-order-payment-components.test.ts), [tests/phone-order-source.test.ts](../../tests/phone-order-source.test.ts), [tests/post-meeting-identity.test.ts](../../tests/post-meeting-identity.test.ts).

**Negative coverage:** PPAY-SECURITY, PPAY-ORIGIN, PPAY-VERIFY, PPAY-LEGACY, PPAY-ADDRESS, PPAY-PG.

**Executed result:** PASS:1324 passed,0 failed,0 skipped; production candidate build/types and8actual local browser observations pass.

**Gate PPAY-G01:** Approved bounded software/web requirement verified by1324/1324 full regressions, actual private-link/staff browser checks, restricted PostgreSQL/concurrency and exact reviewed source. Real external provider/device holds remain separately explicit.

**Outstanding:** No remaining bounded local software gate. Actual external messaging/live payment and broader native/physical/production gates remain in operationalHolds; publication is tracked in PPAY-08.

**Evidence:** [docs/phone-order-payments/evidence/migration-preservation.json](../../docs/phone-order-payments/evidence/migration-preservation.json), [docs/phone-order-payments/evidence/runtime-access.json](../../docs/phone-order-payments/evidence/runtime-access.json), [docs/phone-order-payments/evidence/customer-confirmed-unpaid.jpg](../../docs/phone-order-payments/evidence/customer-confirmed-unpaid.jpg), [docs/phone-order-payments/evidence/staff-payment-action.jpg](../../docs/phone-order-payments/evidence/staff-payment-action.jpg), [docs/phone-order-payments/evidence/full-regression.txt](../../docs/phone-order-payments/evidence/full-regression.txt), [docs/phone-order-payments/evidence/verification-summary.json](../../docs/phone-order-payments/evidence/verification-summary.json), [docs/phone-order-payments/evidence/local-browser.json](../../docs/phone-order-payments/evidence/local-browser.json), [docs/phone-order-payments/evidence/remote-source.json](../../docs/phone-order-payments/evidence/remote-source.json), [docs/phone-order-payments/evidence/source-isolation.json](../../docs/phone-order-payments/evidence/source-isolation.json), [docs/phone-order-payments/evidence/release-verification.json](../../docs/phone-order-payments/evidence/release-verification.json), [docs/phone-order-payments/evidence/candidate-hosted.json](../../docs/phone-order-payments/evidence/candidate-hosted.json), [docs/phone-order-payments/evidence/stable-hosted.json](../../docs/phone-order-payments/evidence/stable-hosted.json), [docs/phone-order-payments/evidence/cleanup-hosted.json](../../docs/phone-order-payments/evidence/cleanup-hosted.json), [docs/phone-order-payments/evidence/published-phone-order.jpg](../../docs/phone-order-payments/evidence/published-phone-order.jpg), [docs/phone-order-payments/evidence/documentation-check.json](../../docs/phone-order-payments/evidence/documentation-check.json).

## PPAY-02 — VERIFIED

First-time customer confirms basic contact/profile and complete delivery address before payment; never grants account-wide access from a payment link

**Files:** [apps/web/lib/phone-order-payments.ts](../../apps/web/lib/phone-order-payments.ts), [apps/web/components/phone-order-payment.tsx](../../apps/web/components/phone-order-payment.tsx), [apps/web/lib/gas-delivery.ts](../../apps/web/lib/gas-delivery.ts).

**Authority:** Canonical order destination, users contact/email/provisional, account_addresses and profile completion fingerprint.

**Controls:** Original normalized phone and existing account email immutable; no email ownership claim or account activation; duplicate-email denial; area and same-visit scope fixed; invoice/intent edit freeze; changed street invalidates prior coverage.

**Tests:** PPAY-JOURNEY, PPAY-SECURITY, PPAY-ADDRESS, PPAY-CUSTOMER-UI; [tests/phone-order-payments.test.ts](../../tests/phone-order-payments.test.ts), [tests/phone-order-payments-postgres.test.ts](../../tests/phone-order-payments-postgres.test.ts), [tests/phone-order-migration.test.ts](../../tests/phone-order-migration.test.ts), [tests/phone-order-payment-components.test.ts](../../tests/phone-order-payment-components.test.ts), [tests/phone-order-source.test.ts](../../tests/phone-order-source.test.ts).

**Negative coverage:** PPAY-SECURITY, PPAY-ORIGIN, PPAY-VERIFY, PPAY-LEGACY, PPAY-ADDRESS, PPAY-PG.

**Executed result:** PASS:1324 passed,0 failed,0 skipped; production candidate build/types and8actual local browser observations pass.

**Gate PPAY-G02:** Approved bounded software/web requirement verified by1324/1324 full regressions, actual private-link/staff browser checks, restricted PostgreSQL/concurrency and exact reviewed source. Real external provider/device holds remain separately explicit.

**Outstanding:** No remaining bounded local software gate. Actual external messaging/live payment and broader native/physical/production gates remain in operationalHolds; publication is tracked in PPAY-08.

**Evidence:** [docs/phone-order-payments/evidence/migration-preservation.json](../../docs/phone-order-payments/evidence/migration-preservation.json), [docs/phone-order-payments/evidence/runtime-access.json](../../docs/phone-order-payments/evidence/runtime-access.json), [docs/phone-order-payments/evidence/customer-confirmed-unpaid.jpg](../../docs/phone-order-payments/evidence/customer-confirmed-unpaid.jpg), [docs/phone-order-payments/evidence/staff-payment-action.jpg](../../docs/phone-order-payments/evidence/staff-payment-action.jpg), [docs/phone-order-payments/evidence/full-regression.txt](../../docs/phone-order-payments/evidence/full-regression.txt), [docs/phone-order-payments/evidence/verification-summary.json](../../docs/phone-order-payments/evidence/verification-summary.json), [docs/phone-order-payments/evidence/local-browser.json](../../docs/phone-order-payments/evidence/local-browser.json), [docs/phone-order-payments/evidence/remote-source.json](../../docs/phone-order-payments/evidence/remote-source.json), [docs/phone-order-payments/evidence/source-isolation.json](../../docs/phone-order-payments/evidence/source-isolation.json), [docs/phone-order-payments/evidence/release-verification.json](../../docs/phone-order-payments/evidence/release-verification.json), [docs/phone-order-payments/evidence/candidate-hosted.json](../../docs/phone-order-payments/evidence/candidate-hosted.json), [docs/phone-order-payments/evidence/stable-hosted.json](../../docs/phone-order-payments/evidence/stable-hosted.json), [docs/phone-order-payments/evidence/cleanup-hosted.json](../../docs/phone-order-payments/evidence/cleanup-hosted.json), [docs/phone-order-payments/evidence/published-phone-order.jpg](../../docs/phone-order-payments/evidence/published-phone-order.jpg), [docs/phone-order-payments/evidence/documentation-check.json](../../docs/phone-order-payments/evidence/documentation-check.json).

## PPAY-03 — VERIFIED

Existing and new customers use a private bounded link without mandatory prior app login, scoped to exactly their order and current balance

**Files:** [apps/web/lib/phone-order-http.ts](../../apps/web/lib/phone-order-http.ts), [apps/web/lib/phone-order-payments.ts](../../apps/web/lib/phone-order-payments.ts), [apps/web/lib/payments/orchestrator.ts](../../apps/web/lib/payments/orchestrator.ts), [apps/web/app/api/phone-orders/[operation]/route.ts](../../apps/web/app/api/phone-orders/[operation]/route.ts), [apps/web/app/phone-order/page.tsx](../../apps/web/app/phone-order/page.tsx), [apps/web/components/phone-order-payment.tsx](../../apps/web/components/phone-order-payment.tsx).

**Authority:** Random256-bit capability digest/sealed token, current canonical order/invoice and payment intent.

**Controls:** Expiry/revocation/current issuer/customer/branch checked; private scoped HttpOnly Secure SameSite cookie; secret removed from URL, no storage/log/full session; no-store/no-referrer/noindex; strict16KB body, rate and origin controls; server chooses exact order/invoice target, no wallet/foreign intent.

**Tests:** PPAY-SECURITY, PPAY-ORIGIN, PPAY-CUSTOMER-UI, PPAY-PG; [tests/phone-order-payments.test.ts](../../tests/phone-order-payments.test.ts), [tests/phone-order-payments-postgres.test.ts](../../tests/phone-order-payments-postgres.test.ts), [tests/phone-order-migration.test.ts](../../tests/phone-order-migration.test.ts), [tests/phone-order-payment-components.test.ts](../../tests/phone-order-payment-components.test.ts), [tests/phone-order-source.test.ts](../../tests/phone-order-source.test.ts).

**Negative coverage:** PPAY-SECURITY, PPAY-ORIGIN, PPAY-VERIFY, PPAY-LEGACY, PPAY-ADDRESS, PPAY-PG.

**Executed result:** PASS:1324 passed,0 failed,0 skipped; production candidate build/types and8actual local browser observations pass.

**Gate PPAY-G03:** Approved bounded software/web requirement verified by1324/1324 full regressions, actual private-link/staff browser checks, restricted PostgreSQL/concurrency and exact reviewed source. Real external provider/device holds remain separately explicit.

**Outstanding:** No remaining bounded local software gate. Actual external messaging/live payment and broader native/physical/production gates remain in operationalHolds; publication is tracked in PPAY-08.

**Evidence:** [docs/phone-order-payments/evidence/migration-preservation.json](../../docs/phone-order-payments/evidence/migration-preservation.json), [docs/phone-order-payments/evidence/runtime-access.json](../../docs/phone-order-payments/evidence/runtime-access.json), [docs/phone-order-payments/evidence/customer-confirmed-unpaid.jpg](../../docs/phone-order-payments/evidence/customer-confirmed-unpaid.jpg), [docs/phone-order-payments/evidence/staff-payment-action.jpg](../../docs/phone-order-payments/evidence/staff-payment-action.jpg), [docs/phone-order-payments/evidence/full-regression.txt](../../docs/phone-order-payments/evidence/full-regression.txt), [docs/phone-order-payments/evidence/verification-summary.json](../../docs/phone-order-payments/evidence/verification-summary.json), [docs/phone-order-payments/evidence/local-browser.json](../../docs/phone-order-payments/evidence/local-browser.json), [docs/phone-order-payments/evidence/remote-source.json](../../docs/phone-order-payments/evidence/remote-source.json), [docs/phone-order-payments/evidence/source-isolation.json](../../docs/phone-order-payments/evidence/source-isolation.json), [docs/phone-order-payments/evidence/release-verification.json](../../docs/phone-order-payments/evidence/release-verification.json), [docs/phone-order-payments/evidence/candidate-hosted.json](../../docs/phone-order-payments/evidence/candidate-hosted.json), [docs/phone-order-payments/evidence/stable-hosted.json](../../docs/phone-order-payments/evidence/stable-hosted.json), [docs/phone-order-payments/evidence/cleanup-hosted.json](../../docs/phone-order-payments/evidence/cleanup-hosted.json), [docs/phone-order-payments/evidence/published-phone-order.jpg](../../docs/phone-order-payments/evidence/published-phone-order.jpg), [docs/phone-order-payments/evidence/documentation-check.json](../../docs/phone-order-payments/evidence/documentation-check.json).

## PPAY-04 — PARTIAL

Support explicit email or WhatsApp link delivery and honest queued/sent/unavailable states through existing encrypted messaging, consent and provider controls

**Files:** [apps/web/lib/phone-order-payments.ts](../../apps/web/lib/phone-order-payments.ts), [apps/web/lib/channel-messaging.ts](../../apps/web/lib/channel-messaging.ts), [apps/web/lib/transactional-mail.ts](../../apps/web/lib/transactional-mail.ts), [apps/web/components/phone-order-payment-actions.tsx](../../apps/web/components/phone-order-payment-actions.tsx).

**Authority:** Encrypted message_outbox, actual current recipient, transactional channel consent/version, provider delivery states and link lifecycle.

**Controls:** Explicit caller request/channel; encryption fail-closed; dedupe; disabled providers never claimed sent; worker cancels paid/closed/revoked/expired/recipient-stale links before external delivery.

**Tests:** PPAY-MESSAGES, PPAY-STAFF-UI; [tests/phone-order-payments.test.ts](../../tests/phone-order-payments.test.ts), [tests/phone-order-payments-postgres.test.ts](../../tests/phone-order-payments-postgres.test.ts), [tests/phone-order-migration.test.ts](../../tests/phone-order-migration.test.ts), [tests/phone-order-payment-components.test.ts](../../tests/phone-order-payment-components.test.ts), [tests/phone-order-source.test.ts](../../tests/phone-order-source.test.ts).

**Negative coverage:** PPAY-SECURITY, PPAY-ORIGIN, PPAY-VERIFY, PPAY-LEGACY, PPAY-ADDRESS, PPAY-PG.

**Executed result:** Focused synthetic flow/role/concurrency/migration/components pass; full frozen-source suite and final hosted acceptance pending.

**Gate PPAY-G04:** Encrypted retry-safe queue, worker lifecycle guards, channel UI and honest not-sent results verified. Actual external email/WhatsApp delivery has not been configured or tested.

**Outstanding:** Actual email/WhatsApp delivery, approved templates/sender/consent and live merchant payment acceptance remain unconfigured/unexecuted. Current payment integration is sandbox/test-only; live enablement unsupported. Synthetic verification does not clear this operational gate.

**Evidence:** [docs/phone-order-payments/evidence/migration-preservation.json](../../docs/phone-order-payments/evidence/migration-preservation.json), [docs/phone-order-payments/evidence/runtime-access.json](../../docs/phone-order-payments/evidence/runtime-access.json), [docs/phone-order-payments/evidence/customer-confirmed-unpaid.jpg](../../docs/phone-order-payments/evidence/customer-confirmed-unpaid.jpg), [docs/phone-order-payments/evidence/staff-payment-action.jpg](../../docs/phone-order-payments/evidence/staff-payment-action.jpg), [docs/phone-order-payments/evidence/full-regression.txt](../../docs/phone-order-payments/evidence/full-regression.txt), [docs/phone-order-payments/evidence/verification-summary.json](../../docs/phone-order-payments/evidence/verification-summary.json), [docs/phone-order-payments/evidence/local-browser.json](../../docs/phone-order-payments/evidence/local-browser.json), [docs/phone-order-payments/evidence/remote-source.json](../../docs/phone-order-payments/evidence/remote-source.json), [docs/phone-order-payments/evidence/source-isolation.json](../../docs/phone-order-payments/evidence/source-isolation.json), [docs/phone-order-payments/evidence/release-verification.json](../../docs/phone-order-payments/evidence/release-verification.json), [docs/phone-order-payments/evidence/candidate-hosted.json](../../docs/phone-order-payments/evidence/candidate-hosted.json), [docs/phone-order-payments/evidence/stable-hosted.json](../../docs/phone-order-payments/evidence/stable-hosted.json), [docs/phone-order-payments/evidence/cleanup-hosted.json](../../docs/phone-order-payments/evidence/cleanup-hosted.json), [docs/phone-order-payments/evidence/published-phone-order.jpg](../../docs/phone-order-payments/evidence/published-phone-order.jpg), [docs/phone-order-payments/evidence/documentation-check.json](../../docs/phone-order-payments/evidence/documentation-check.json).

## PPAY-05 — PARTIAL

Verify payment server-side, confirm the phone order once, deny unpaid dispatch and preserve existing ledger/idempotency/refund/invoice controls

**Files:** [apps/web/lib/phone-order-payment-state.ts](../../apps/web/lib/phone-order-payment-state.ts), [apps/web/lib/payments/orchestrator.ts](../../apps/web/lib/payments/orchestrator.ts), [apps/web/lib/order-tracking.ts](../../apps/web/lib/order-tracking.ts), [apps/web/lib/release-checks.ts](../../apps/web/lib/release-checks.ts).

**Authority:** Authoritative provider response, current intent quote, verified_payments/payment_postings, invoice balance/refunds and order events.

**Controls:** Exact server-verified amount/currency/email/provider/attempt; no browser-paid claim; once-only ledger/confirmation; all phone dispatch denies COD override; historical fully-paid pre083 evidence retained; existing refund/corrected-obligation checks remain.

**Tests:** PPAY-JOURNEY, PPAY-VERIFY, PPAY-LEGACY, PPAY-PG; [tests/phone-order-payments.test.ts](../../tests/phone-order-payments.test.ts), [tests/phone-order-payments-postgres.test.ts](../../tests/phone-order-payments-postgres.test.ts), [tests/phone-order-migration.test.ts](../../tests/phone-order-migration.test.ts), [tests/phone-order-payment-components.test.ts](../../tests/phone-order-payment-components.test.ts), [tests/phone-order-source.test.ts](../../tests/phone-order-source.test.ts).

**Negative coverage:** PPAY-SECURITY, PPAY-ORIGIN, PPAY-VERIFY, PPAY-LEGACY, PPAY-ADDRESS, PPAY-PG.

**Executed result:** Focused synthetic flow/role/concurrency/migration/components pass; full frozen-source suite and final hosted acceptance pending.

**Gate PPAY-G05:** Canonical prepayment/verification/ledger/confirmation and unpaid-dispatch guards pass synthetic connected/race tests. Live provider collection is unsupported and untested; no real money used.

**Outstanding:** Actual email/WhatsApp delivery, approved templates/sender/consent and live merchant payment acceptance remain unconfigured/unexecuted. Current payment integration is sandbox/test-only; live enablement unsupported. Synthetic verification does not clear this operational gate.

**Evidence:** [docs/phone-order-payments/evidence/migration-preservation.json](../../docs/phone-order-payments/evidence/migration-preservation.json), [docs/phone-order-payments/evidence/runtime-access.json](../../docs/phone-order-payments/evidence/runtime-access.json), [docs/phone-order-payments/evidence/customer-confirmed-unpaid.jpg](../../docs/phone-order-payments/evidence/customer-confirmed-unpaid.jpg), [docs/phone-order-payments/evidence/staff-payment-action.jpg](../../docs/phone-order-payments/evidence/staff-payment-action.jpg), [docs/phone-order-payments/evidence/full-regression.txt](../../docs/phone-order-payments/evidence/full-regression.txt), [docs/phone-order-payments/evidence/verification-summary.json](../../docs/phone-order-payments/evidence/verification-summary.json), [docs/phone-order-payments/evidence/local-browser.json](../../docs/phone-order-payments/evidence/local-browser.json), [docs/phone-order-payments/evidence/remote-source.json](../../docs/phone-order-payments/evidence/remote-source.json), [docs/phone-order-payments/evidence/source-isolation.json](../../docs/phone-order-payments/evidence/source-isolation.json), [docs/phone-order-payments/evidence/release-verification.json](../../docs/phone-order-payments/evidence/release-verification.json), [docs/phone-order-payments/evidence/candidate-hosted.json](../../docs/phone-order-payments/evidence/candidate-hosted.json), [docs/phone-order-payments/evidence/stable-hosted.json](../../docs/phone-order-payments/evidence/stable-hosted.json), [docs/phone-order-payments/evidence/cleanup-hosted.json](../../docs/phone-order-payments/evidence/cleanup-hosted.json), [docs/phone-order-payments/evidence/published-phone-order.jpg](../../docs/phone-order-payments/evidence/published-phone-order.jpg), [docs/phone-order-payments/evidence/documentation-check.json](../../docs/phone-order-payments/evidence/documentation-check.json).

## PPAY-06 — VERIFIED

Require verified prepayment for every phone order including same-visit extras; keep zero additional delivery fee, original driver/trip and corrected doorstep dispense/photo checks

**Files:** [apps/web/lib/same-visit-orders.ts](../../apps/web/lib/same-visit-orders.ts), [apps/web/lib/phone-order-payment-state.ts](../../apps/web/lib/phone-order-payment-state.ts), [apps/web/components/same-visit-order.tsx](../../apps/web/components/same-visit-order.tsx), [apps/web/lib/order-tracking.ts](../../apps/web/lib/order-tracking.ts).

**Authority:** Immutable order_visit_links, current original driver/trip/privilege, acknowledged vehicle custody, separate extra order payment/dispensing/photo.

**Controls:** Child stays placed/unassigned until paid; additional delivery0; recheck existing driver and staff privilege/release gates in savepoint, retain paid order if assignment blocked; no customer-cylinder registry/inspection; own current photo and independent returns/trip closure.

**Tests:** PPAY-EXTRA, VISIT-JOURNEY, VISIT-LPG, VISIT-SERIAL, DRF-EXTRA, PPAY-JOURNEY; [tests/phone-order-payments.test.ts](../../tests/phone-order-payments.test.ts), [tests/phone-order-payments-postgres.test.ts](../../tests/phone-order-payments-postgres.test.ts), [tests/phone-order-migration.test.ts](../../tests/phone-order-migration.test.ts), [tests/phone-order-payment-components.test.ts](../../tests/phone-order-payment-components.test.ts), [tests/phone-order-source.test.ts](../../tests/phone-order-source.test.ts), [tests/same-visit-orders.test.ts](../../tests/same-visit-orders.test.ts), [tests/doorstep-refill.test.ts](../../tests/doorstep-refill.test.ts).

**Negative coverage:** PPAY-SECURITY, PPAY-ORIGIN, PPAY-VERIFY, PPAY-LEGACY, PPAY-ADDRESS, PPAY-PG.

**Executed result:** PASS:1324 passed,0 failed,0 skipped; production candidate build/types and8actual local browser observations pass.

**Gate PPAY-G06:** Approved bounded software/web requirement verified by1324/1324 full regressions, actual private-link/staff browser checks, restricted PostgreSQL/concurrency and exact reviewed source. Real external provider/device holds remain separately explicit.

**Outstanding:** No remaining bounded local software gate. Actual external messaging/live payment and broader native/physical/production gates remain in operationalHolds; publication is tracked in PPAY-08.

**Evidence:** [docs/phone-order-payments/evidence/migration-preservation.json](../../docs/phone-order-payments/evidence/migration-preservation.json), [docs/phone-order-payments/evidence/runtime-access.json](../../docs/phone-order-payments/evidence/runtime-access.json), [docs/phone-order-payments/evidence/customer-confirmed-unpaid.jpg](../../docs/phone-order-payments/evidence/customer-confirmed-unpaid.jpg), [docs/phone-order-payments/evidence/staff-payment-action.jpg](../../docs/phone-order-payments/evidence/staff-payment-action.jpg), [docs/phone-order-payments/evidence/full-regression.txt](../../docs/phone-order-payments/evidence/full-regression.txt), [docs/phone-order-payments/evidence/verification-summary.json](../../docs/phone-order-payments/evidence/verification-summary.json), [docs/phone-order-payments/evidence/local-browser.json](../../docs/phone-order-payments/evidence/local-browser.json), [docs/phone-order-payments/evidence/remote-source.json](../../docs/phone-order-payments/evidence/remote-source.json), [docs/phone-order-payments/evidence/source-isolation.json](../../docs/phone-order-payments/evidence/source-isolation.json), [docs/phone-order-payments/evidence/release-verification.json](../../docs/phone-order-payments/evidence/release-verification.json), [docs/phone-order-payments/evidence/candidate-hosted.json](../../docs/phone-order-payments/evidence/candidate-hosted.json), [docs/phone-order-payments/evidence/stable-hosted.json](../../docs/phone-order-payments/evidence/stable-hosted.json), [docs/phone-order-payments/evidence/cleanup-hosted.json](../../docs/phone-order-payments/evidence/cleanup-hosted.json), [docs/phone-order-payments/evidence/published-phone-order.jpg](../../docs/phone-order-payments/evidence/published-phone-order.jpg), [docs/phone-order-payments/evidence/documentation-check.json](../../docs/phone-order-payments/evidence/documentation-check.json).

## PPAY-07 — VERIFIED

Provide connected staff/customer UI, positive/negative/concurrent tests, current manuals and stable traceability with no dropped holds

**Files:** [apps/web/components/admin-order-details.tsx](../../apps/web/components/admin-order-details.tsx), [apps/web/components/phone-order-payment-actions.tsx](../../apps/web/components/phone-order-payment-actions.tsx), [apps/web/lib/dispatch-centre.ts](../../apps/web/lib/dispatch-centre.ts), [docs/user-manual/phone-order-payments.md](../../docs/user-manual/phone-order-payments.md), [docs/user-manual/doorstep-gas-refills.md](../../docs/user-manual/doorstep-gas-refills.md), [docs/user-manual/same-visit-orders.md](../../docs/user-manual/same-visit-orders.md), [docs/user-manual/dispatch-setup.md](../../docs/user-manual/dispatch-setup.md), [docs/user-manual/order-to-delivery.md](../../docs/user-manual/order-to-delivery.md), [docs/user-manual/owner-settings-complete.md](../../docs/user-manual/owner-settings-complete.md).

**Authority:** Actual connected browser UI and API tests; source manifests; existing manuals and stable RTMs.

**Controls:** Single order preparation payment action; saved link/send/revoke clears modal dirty state; pending request blocks close; preserves explicit failures and existing IDs/holds, no route-only completion.

**Tests:** PPAY-CUSTOMER-UI, PPAY-STAFF-UI, PPAY-SOURCE, PPAY-MIGRATION; [tests/phone-order-payments.test.ts](../../tests/phone-order-payments.test.ts), [tests/phone-order-payments-postgres.test.ts](../../tests/phone-order-payments-postgres.test.ts), [tests/phone-order-migration.test.ts](../../tests/phone-order-migration.test.ts), [tests/phone-order-payment-components.test.ts](../../tests/phone-order-payment-components.test.ts), [tests/phone-order-source.test.ts](../../tests/phone-order-source.test.ts).

**Negative coverage:** PPAY-SECURITY, PPAY-ORIGIN, PPAY-VERIFY, PPAY-LEGACY, PPAY-ADDRESS, PPAY-PG.

**Executed result:** PASS:1324 passed,0 failed,0 skipped; production candidate build/types and8actual local browser observations pass.

**Gate PPAY-G07:** Approved bounded software/web requirement verified by1324/1324 full regressions, actual private-link/staff browser checks, restricted PostgreSQL/concurrency and exact reviewed source. Real external provider/device holds remain separately explicit.

**Outstanding:** No remaining bounded local software gate. Actual external messaging/live payment and broader native/physical/production gates remain in operationalHolds; publication is tracked in PPAY-08.

**Evidence:** [docs/phone-order-payments/evidence/migration-preservation.json](../../docs/phone-order-payments/evidence/migration-preservation.json), [docs/phone-order-payments/evidence/runtime-access.json](../../docs/phone-order-payments/evidence/runtime-access.json), [docs/phone-order-payments/evidence/customer-confirmed-unpaid.jpg](../../docs/phone-order-payments/evidence/customer-confirmed-unpaid.jpg), [docs/phone-order-payments/evidence/staff-payment-action.jpg](../../docs/phone-order-payments/evidence/staff-payment-action.jpg), [docs/phone-order-payments/evidence/full-regression.txt](../../docs/phone-order-payments/evidence/full-regression.txt), [docs/phone-order-payments/evidence/verification-summary.json](../../docs/phone-order-payments/evidence/verification-summary.json), [docs/phone-order-payments/evidence/local-browser.json](../../docs/phone-order-payments/evidence/local-browser.json), [docs/phone-order-payments/evidence/remote-source.json](../../docs/phone-order-payments/evidence/remote-source.json), [docs/phone-order-payments/evidence/source-isolation.json](../../docs/phone-order-payments/evidence/source-isolation.json), [docs/phone-order-payments/evidence/release-verification.json](../../docs/phone-order-payments/evidence/release-verification.json), [docs/phone-order-payments/evidence/candidate-hosted.json](../../docs/phone-order-payments/evidence/candidate-hosted.json), [docs/phone-order-payments/evidence/stable-hosted.json](../../docs/phone-order-payments/evidence/stable-hosted.json), [docs/phone-order-payments/evidence/cleanup-hosted.json](../../docs/phone-order-payments/evidence/cleanup-hosted.json), [docs/phone-order-payments/evidence/published-phone-order.jpg](../../docs/phone-order-payments/evidence/published-phone-order.jpg), [docs/phone-order-payments/evidence/documentation-check.json](../../docs/phone-order-payments/evidence/documentation-check.json).

## PPAY-08 — VERIFIED

Publish reviewed changes only to existing demo after schema/runtime/source/hosted checks, preserve unrelated work and no real customer messages/payments or mobile binaries

**Files:** [database/migrations/083_phone_order_payments.sql](../../database/migrations/083_phone_order_payments.sql), [apps/web/lib/db.ts](../../apps/web/lib/db.ts), [deploy/phone-order-schema-check.ts](../../deploy/phone-order-schema-check.ts), [docs/phone-order-payments/migration-083-reviewed.sql](../../docs/phone-order-payments/migration-083-reviewed.sql), [scripts/verify-phone-order-payments-hosted.mjs](../../scripts/verify-phone-order-payments-hosted.mjs), [docs/phone-order-payments/reviewed-source-changes.json](../../docs/phone-order-payments/reviewed-source-changes.json), [scripts/lib/reviewed-phone-order-source.mjs](../../scripts/lib/reviewed-phone-order-source.mjs).

**Authority:** Approved Neon owner SQL migration; existing runtime role/RLS; exact released archive; current hosted role/read snapshots.

**Controls:** Explicit user action-time approval; additive only, no business-row rewrite or runtime DDL/delete; isolated reviewed-source release; no unrelated auth/native source or binary/provider activation; own verifier sessions only.

**Tests:** PPAY-PG, PPAY-MIGRATION, PPAY-SOURCE, PPAY-H-PRIVATE, PPAY-H-PRESERVATION; [tests/phone-order-payments.test.ts](../../tests/phone-order-payments.test.ts), [tests/phone-order-payments-postgres.test.ts](../../tests/phone-order-payments-postgres.test.ts), [tests/phone-order-migration.test.ts](../../tests/phone-order-migration.test.ts), [tests/phone-order-payment-components.test.ts](../../tests/phone-order-payment-components.test.ts), [tests/phone-order-source.test.ts](../../tests/phone-order-source.test.ts).

**Negative coverage:** PPAY-SECURITY, PPAY-ORIGIN, PPAY-VERIFY, PPAY-LEGACY, PPAY-ADDRESS, PPAY-PG.

**Executed result:** PASS:1324/1324 regressions, build/types, exact472remote files,3baseline/5candidate/5stable/1cleanupgroups,8localUIcases and actual published UI.

**Gate PPAY-G08:** User-approved083 committed with restricted runtime/RLS checks and25critical table/identity preservation. READY exact472-file isolated release promoted to existing demo. Candidate5/stable5 groups, actual published phone form and own-session cleanup pass; no hosted business order write or unrelated auth/native release.

**Outstanding:** No remaining bounded demo publication gate. External messaging/live-payment and broader device/physical/commercial production gates remain as explicit operational holds.

**Evidence:** [docs/phone-order-payments/evidence/migration-preservation.json](../../docs/phone-order-payments/evidence/migration-preservation.json), [docs/phone-order-payments/evidence/runtime-access.json](../../docs/phone-order-payments/evidence/runtime-access.json), [docs/phone-order-payments/evidence/customer-confirmed-unpaid.jpg](../../docs/phone-order-payments/evidence/customer-confirmed-unpaid.jpg), [docs/phone-order-payments/evidence/staff-payment-action.jpg](../../docs/phone-order-payments/evidence/staff-payment-action.jpg), [docs/phone-order-payments/evidence/full-regression.txt](../../docs/phone-order-payments/evidence/full-regression.txt), [docs/phone-order-payments/evidence/verification-summary.json](../../docs/phone-order-payments/evidence/verification-summary.json), [docs/phone-order-payments/evidence/local-browser.json](../../docs/phone-order-payments/evidence/local-browser.json), [docs/phone-order-payments/evidence/remote-source.json](../../docs/phone-order-payments/evidence/remote-source.json), [docs/phone-order-payments/evidence/source-isolation.json](../../docs/phone-order-payments/evidence/source-isolation.json), [docs/phone-order-payments/evidence/release-verification.json](../../docs/phone-order-payments/evidence/release-verification.json), [docs/phone-order-payments/evidence/candidate-hosted.json](../../docs/phone-order-payments/evidence/candidate-hosted.json), [docs/phone-order-payments/evidence/stable-hosted.json](../../docs/phone-order-payments/evidence/stable-hosted.json), [docs/phone-order-payments/evidence/cleanup-hosted.json](../../docs/phone-order-payments/evidence/cleanup-hosted.json), [docs/phone-order-payments/evidence/published-phone-order.jpg](../../docs/phone-order-payments/evidence/published-phone-order.jpg), [docs/phone-order-payments/evidence/documentation-check.json](../../docs/phone-order-payments/evidence/documentation-check.json).

## Operational holds

- **PPAY-EXT-EMAIL — BLOCKED:** SMTP sender/transport/worker disabled or unconfigured; no actual recipient send acceptance.
- **PPAY-EXT-WHATSAPP — BLOCKED:** Approved provider/template/delivery acceptance not executed; workers remain disabled.
- **PPAY-EXT-LIVE-PAYMENT — BLOCKED:** Existing supported integration is sandbox/test/synthetic only. No live payment activation or actual money collection.
- **PPAY-EXT-DEVICE-PHYSICAL — NOT_RUN:** No revised native/physical delivery walkthrough or mobile binary; earlier DRF/native and production NO-GO/import/retain-all gates remain.

## Scope history

- 2026-11-25: User clarifies staff-created phone order→basic customer profile/address→private email/WhatsApp payment link→provider-verified payment→confirmation→driver fulfilment. Supersedes normal phone-order COD assumption in DRF; same-visit prepayment scope subsequently confirmed in the next amendment.
- 2026-11-25: User explicitly confirms prepayment for EVERY phone order, including extra orders on an existing visit. No additional delivery fee remains for same-visit extras.
- 2026-11-25: Explicitly supersedes phone COD in DRF-01/05 and immediate unpaid extra assignment in VISIT-02/04/05. Historical self-service COD, prior evidence/IDs and broader NO-GO/import/native holds retained. Adds legacy fully-paid compatibility, current-address coverage recheck, migration083/release checker and modal saved-state repair.
- 2026-11-25: Existing demo READY dpl_AxARUM2J2qV5VrE9ih9P7QLAm7Rd /472remote files verified. Full1324/0fail/0skip; candidate/stable/state preservation and UI pass. No actual provider send/payment or mobile binary.6requirements verified,2partial for actual external messaging/live collection,0excluded; original NO-GO retained.

Existing production NO-GO, import/retain-all, disabled real providers and unrelated device/native holds preserved.
