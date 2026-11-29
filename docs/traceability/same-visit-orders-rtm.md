# Same-visit Dispatch requirements traceability

**Scope amendment, 25 November2026:** [PPAY-01–08](phone-order-payments-rtm.md) supersedes phone-order COD and immediate unpaid-extra assignment. All phone orders require confirmed profile/address and verified prepayment; same-visit zero delivery fee/original driver remain. This historical matrix, IDs, evidence and wider holds are retained; self-service COD is unchanged.
Existing NO-GO/import/retain-all and unrelated provider/physical/device gates preserved.

Scope: web software acceptance and publication to the existing isolated client demo. All seven bounded requirements/gates are verified; no mobile binary or unrelated authentication redesign was published.

| ID | Requirement | Status | Acceptance |
| --- | --- | --- | --- |
| VISIT-01 | Separate order preparation from driver readiness, with direct resolution actions | VERIFIED_COMPLETE | Actual assignment UI shows one shared preparation blocker with direct inspection/coverage/invoice actions, separately selectable ready/busy drivers, compact driver blockers; direct inspection action verified in browser. |
| VISIT-02 | Create an independently priced extra order linked to an active same-customer/address driver visit, charging zero additional delivery | VERIFIED_COMPLETE | Separate extra order has zero additional delivery fee and same driver while original is assigned/outbound. Existing delivery fee and paid/invoiced records remain unchanged; normal new-visit pricing/capacity controls pass. |
| VISIT-03 | Enforce trusted parent/trip/driver, immutable scope, role/branch, idempotency and stale quote controls | VERIFIED_COMPLETE | Positive/revocation/stale/replay tests and independent PostgreSQL connection races pass: duplicate creates one child; competing stock never oversells. Existing parent cannot move while children unresolved. |
| VISIT-04 | Support multiple simultaneous orders on one driver trip while preserving payment, inventory, safety, custody and trip reconciliation | VERIFIED_COMPLETE | Two orders on the active customer visit independently acknowledge/deliver/confirm/collect and reconcile; surplus product and LPG independently returned, then trip ends. Gas negative unpaid check precedes a labelled verified-payment fixture; this is not live provider/physical acceptance. |
| VISIT-05 | Expose simple extra-order review/create/assign steps and clear linked references in order details | VERIFIED_COMPLETE | Actual browser created separate ₦3,500 hose extra assigned to original driver, no new fee; original ₦8,500 untouched. Component tests verify review/create/retry and open actual child order. |
| VISIT-06 | Execute connected and negative acceptance; update manual and matrix with release limitations | VERIFIED_COMPLETE | Manual/matrix map actual implementation, authoritative controls and honest local/hosted boundaries.1303 full regressions,13 source checks, traceability, build/types, actual local/browser and hosted demo acceptance pass. Hosted publication complete in VISIT-07; unrelated authentication/mobile work excluded. |
| VISIT-07 | Apply additive schema082 with authorised migration-owner access, publish the isolated approved web release and verify hosted acceptance without changing unrelated source or data | VERIFIED_COMPLETE | Existing authorised Neon operator applied082 and verified forced RLS/minimum runtime access.150 full existing tables match historical snapshot;37 user records match except normal driver heartbeat; original audit prefix preserved. Exact460-file source archive verified; Ready candidate/stable hosted role/read/preservation checks, actual owner UI/direct action and own-session cleanup pass. Existing demo alias resolves to verified deployment. |

Coverage: **7 verified / 7 total; 0 partial, blocked, defective, untested or excluded**. Stable VISIT-01–06 IDs retained. VISIT-07 explicitly records the discovered migration/publication dependency and its resolution; its earlier blocked state remains in the change log.

The [machine-readable matrix](same-visit-orders-rtm.json) maps each requirement to actual files, authoritative sources, security controls, executed tests/evidence, acceptance gates, status/reason and outstanding work. [Implementation/release evidence](../same-visit-orders/README.md) · [Manual](../user-manual/same-visit-orders.md).

Full repository: **1,303 passed / 0 failed / 0 skipped**, including independent local PostgreSQL. Production web build/types and13 source checks pass. Hosted acceptance:3 baseline,4 candidate,4 stable,1 cleanup groups; actual owner readiness/direct inspection UI. All460 actual deployed source archive members match. Stable Ready deployment: `dpl_95Us3kGA1S9YdXWPnHUegeoHDb9n`.

The complete positive extra-order delivery/payment/reconciliation journey uses disposable local service/PostgreSQL/browser fixtures. The gas test seeds a verified-payment fixture only after proving unpaid dispensing is denied. Hosted checks are read-only against existing business records; no real order, payment, physical inspection, communication or provider acceptance is claimed. Original commercial production NO-GO, actual-import/retain-all, provider, physical and device gates remain.


## Doorstep workflow scope correction — 25 November2026

The user corrects the business model: no customer-cylinder registration or inspection for tanker refills. Earlier VISIT-01/VISIT-04 inspection and prepaid-only dispensing evidence is historical. Current acceptance is recorded in [DRF-01–08](doorstep-refill-rtm.md), retaining every VISIT ID/gate and original evidence. Pure gas uses actual dispensing and a fresh photo without OTP; approved branch COD is independently reconciled after actual collection. Separate company cylinder-product controls remain.
