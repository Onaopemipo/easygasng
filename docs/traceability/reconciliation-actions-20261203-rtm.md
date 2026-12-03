# Reconciliation repair and finance actions traceability — 3 December 2026

Existing production NO-GO and native/provider/import/retention holds retained.

Implementation 4/4; verification 0/4; critical 0/2; route 0/1; gates 0/4; excluded 0. This is bounded web UX coverage, not whole-app production readiness.

| Requirement | Status | Gate |
|---|---|---|
| REC03-01 — Repair hosted invoice-list failure using canonical financial documents without rewriting issued records | IMPLEMENTED_UNVERIFIED | REC03-G01 |
| REC03-02 — Expose create/read/update/void workflows with source selection and record action menus in reconciliation | IMPLEMENTED_UNVERIFIED | REC03-G02 |
| REC03-03 — Preserve branch/role/verification/approval, immutable financial history and unsaved drafts | IMPLEMENTED_UNVERIFIED | REC03-G03 |
| REC03-04 — Test locally and publish the existing demo with hosted and source verification | IMPLEMENTED_UNVERIFIED | REC03-G04 |

## REC03-01 — Repair hosted invoice-list failure using canonical financial documents without rewriting issued records

Priority: P0. Scope: Reconciliation web and document adapters/actions; no native builds, live providers, deletion of issued records or new financial ledger.

UI reference: User reconciliation screenshot/error and request for CRUD actions,3 December2026. Route: /admin/reconciliation.

Implementation: `apps/web/app/api/[action]/route.ts`, `apps/web/components/document-library.tsx`, `apps/web/components/order-invoice.tsx`, `apps/web/components/reconciliation.tsx`, `apps/web/lib/financial-documents.ts`, `apps/web/lib/service.ts`, `packages/business-rules/src/staff-privileges.ts`, `apps/web/lib/invoice-sources.ts`, `apps/web/components/reconciliation-invoice-actions.tsx`.

Authoritative source: Existing invoices, service invoice drafts/corrections, verified ledger and canonical source orders/bookings.

Controls: Existing role/branch, immutable invoice history and sensitive verification/independent decisions retained.

Executed IDs: REC03-DOCUMENTS, REC03-ROOT-CAUSE, REC03-UI-LIBRARY. Negative cases: REC03-DOCUMENTS, REC03-SOURCES, REC03-PRIVILEGE, REC03-UI-REVOKED.

Evidence: [regression-final.txt](../../docs/reconciliation-actions-20261203/evidence/regression-final.txt), [frozen-followups.txt](../../docs/reconciliation-actions-20261203/evidence/frozen-followups.txt), [source-frozen.txt](../../docs/reconciliation-actions-20261203/evidence/source-frozen.txt), [root-cause.json](../../docs/reconciliation-actions-20261203/evidence/root-cause.json), [canonical-readback.json](../../docs/reconciliation-actions-20261203/evidence/canonical-readback.json), [local-browser-progress.json](../../docs/reconciliation-actions-20261203/evidence/local-browser-progress.json), [source-release.txt](../../docs/reconciliation-actions-20261203/evidence/source-release.txt), [ui-phone-fix.txt](../../docs/reconciliation-actions-20261203/evidence/ui-phone-fix.txt), [local-browser-final.json](../../docs/reconciliation-actions-20261203/evidence/local-browser-final.json), [explicit-review-tests.txt](../../docs/reconciliation-actions-20261203/evidence/explicit-review-tests.txt), [root-explicit-review.txt](../../docs/reconciliation-actions-20261203/evidence/root-explicit-review.txt), [final-review-guards.txt](../../docs/reconciliation-actions-20261203/evidence/final-review-guards.txt).

84/84 focused regressions,14/14 frozen followups,6/6 source/shared checks,7/7 explicit-review component/source checks and12/12 local browser cases PASS. Production build/types and final7root checks PASS; canonical readback retained.

Local bounded acceptance complete; existing demo publication and hosted read-only confirmation pending.

Outstanding: Final exact-money/responsive/browser checks, root preservation and existing demo rollout. Existing empty historical snapshots require finance review/recovery of original evidence; no reconstruction or financial-history deletion is included.

## REC03-02 — Expose create/read/update/void workflows with source selection and record action menus in reconciliation

Priority: P1. Scope: Reconciliation web and document adapters/actions; no native builds, live providers, deletion of issued records or new financial ledger.

UI reference: User reconciliation screenshot/error and request for CRUD actions,3 December2026. Route: /admin/reconciliation.

Implementation: `apps/web/app/api/[action]/route.ts`, `apps/web/components/document-library.tsx`, `apps/web/components/order-invoice.tsx`, `apps/web/components/reconciliation.tsx`, `apps/web/lib/financial-documents.ts`, `apps/web/lib/service.ts`, `packages/business-rules/src/staff-privileges.ts`, `apps/web/lib/invoice-sources.ts`, `apps/web/components/reconciliation-invoice-actions.tsx`.

Authoritative source: Existing invoices, service invoice drafts/corrections, verified ledger and canonical source orders/bookings.

Controls: Existing role/branch, immutable invoice history and sensitive verification/independent decisions retained.

Executed IDs: REC03-SOURCES, REC03-SERVICE, REC03-UI-SOURCE, REC03-UI-CORRECTION. Negative cases: See critical REC03-03 boundary tests.

Evidence: [regression-final.txt](../../docs/reconciliation-actions-20261203/evidence/regression-final.txt), [frozen-followups.txt](../../docs/reconciliation-actions-20261203/evidence/frozen-followups.txt), [source-frozen.txt](../../docs/reconciliation-actions-20261203/evidence/source-frozen.txt), [root-cause.json](../../docs/reconciliation-actions-20261203/evidence/root-cause.json), [canonical-readback.json](../../docs/reconciliation-actions-20261203/evidence/canonical-readback.json), [local-browser-progress.json](../../docs/reconciliation-actions-20261203/evidence/local-browser-progress.json), [source-release.txt](../../docs/reconciliation-actions-20261203/evidence/source-release.txt), [ui-phone-fix.txt](../../docs/reconciliation-actions-20261203/evidence/ui-phone-fix.txt), [local-browser-final.json](../../docs/reconciliation-actions-20261203/evidence/local-browser-final.json), [explicit-review-tests.txt](../../docs/reconciliation-actions-20261203/evidence/explicit-review-tests.txt), [root-explicit-review.txt](../../docs/reconciliation-actions-20261203/evidence/root-explicit-review.txt), [final-review-guards.txt](../../docs/reconciliation-actions-20261203/evidence/final-review-guards.txt).

84/84 focused regressions,14/14 frozen followups,6/6 source/shared checks,7/7 explicit-review component/source checks and12/12 local browser cases PASS. Production build/types and final7root checks PASS; canonical readback retained.

Local bounded acceptance complete; existing demo publication and hosted read-only confirmation pending.

Outstanding: Final exact-money/responsive/browser checks, root preservation and existing demo rollout. Existing empty historical snapshots require finance review/recovery of original evidence; no reconstruction or financial-history deletion is included.

## REC03-03 — Preserve branch/role/verification/approval, immutable financial history and unsaved drafts

Priority: P0. Scope: Reconciliation web and document adapters/actions; no native builds, live providers, deletion of issued records or new financial ledger.

UI reference: User reconciliation screenshot/error and request for CRUD actions,3 December2026. Route: /admin/reconciliation.

Implementation: `apps/web/app/api/[action]/route.ts`, `apps/web/components/document-library.tsx`, `apps/web/components/order-invoice.tsx`, `apps/web/components/reconciliation.tsx`, `apps/web/lib/financial-documents.ts`, `apps/web/lib/service.ts`, `packages/business-rules/src/staff-privileges.ts`, `apps/web/lib/invoice-sources.ts`, `apps/web/components/reconciliation-invoice-actions.tsx`.

Authoritative source: Existing invoices, service invoice drafts/corrections, verified ledger and canonical source orders/bookings.

Controls: Existing role/branch, immutable invoice history and sensitive verification/independent decisions retained.

Executed IDs: REC03-PRIVILEGE, REC03-UI-READONLY, REC03-UI-REVOKED, REC03-CANONICAL-READBACK, REC03-UI-DECISION, REC03-LOCAL-EXPLICIT-REVIEW. Negative cases: REC03-DOCUMENTS, REC03-SOURCES, REC03-PRIVILEGE, REC03-UI-REVOKED, REC03-UI-DECISION.

Evidence: [regression-final.txt](../../docs/reconciliation-actions-20261203/evidence/regression-final.txt), [frozen-followups.txt](../../docs/reconciliation-actions-20261203/evidence/frozen-followups.txt), [source-frozen.txt](../../docs/reconciliation-actions-20261203/evidence/source-frozen.txt), [root-cause.json](../../docs/reconciliation-actions-20261203/evidence/root-cause.json), [canonical-readback.json](../../docs/reconciliation-actions-20261203/evidence/canonical-readback.json), [local-browser-progress.json](../../docs/reconciliation-actions-20261203/evidence/local-browser-progress.json), [source-release.txt](../../docs/reconciliation-actions-20261203/evidence/source-release.txt), [ui-phone-fix.txt](../../docs/reconciliation-actions-20261203/evidence/ui-phone-fix.txt), [local-browser-final.json](../../docs/reconciliation-actions-20261203/evidence/local-browser-final.json), [explicit-review-tests.txt](../../docs/reconciliation-actions-20261203/evidence/explicit-review-tests.txt), [root-explicit-review.txt](../../docs/reconciliation-actions-20261203/evidence/root-explicit-review.txt), [final-review-guards.txt](../../docs/reconciliation-actions-20261203/evidence/final-review-guards.txt).

84/84 focused regressions,14/14 frozen followups,6/6 source/shared checks,7/7 explicit-review component/source checks and12/12 local browser cases PASS. Production build/types and final7root checks PASS; canonical readback retained.

Local bounded acceptance complete; existing demo publication and hosted read-only confirmation pending.

Outstanding: Final exact-money/responsive/browser checks, root preservation and existing demo rollout. Existing empty historical snapshots require finance review/recovery of original evidence; no reconstruction or financial-history deletion is included.

## REC03-04 — Test locally and publish the existing demo with hosted and source verification

Priority: P1. Scope: Reconciliation web and document adapters/actions; no native builds, live providers, deletion of issued records or new financial ledger.

UI reference: User reconciliation screenshot/error and request for CRUD actions,3 December2026. Route: /admin/reconciliation.

Implementation: `apps/web/app/api/[action]/route.ts`, `apps/web/components/document-library.tsx`, `apps/web/components/order-invoice.tsx`, `apps/web/components/reconciliation.tsx`, `apps/web/lib/financial-documents.ts`, `apps/web/lib/service.ts`, `packages/business-rules/src/staff-privileges.ts`, `apps/web/lib/invoice-sources.ts`, `apps/web/components/reconciliation-invoice-actions.tsx`.

Authoritative source: Existing invoices, service invoice drafts/corrections, verified ledger and canonical source orders/bookings.

Controls: Existing role/branch, immutable invoice history and sensitive verification/independent decisions retained.

Executed IDs: REC03-SOURCE, REC03-LOCAL-RESPONSIVE, REC03-LOCAL-SENSITIVE-FLOW. Negative cases: See critical REC03-03 boundary tests.

Evidence: [regression-final.txt](../../docs/reconciliation-actions-20261203/evidence/regression-final.txt), [frozen-followups.txt](../../docs/reconciliation-actions-20261203/evidence/frozen-followups.txt), [source-frozen.txt](../../docs/reconciliation-actions-20261203/evidence/source-frozen.txt), [root-cause.json](../../docs/reconciliation-actions-20261203/evidence/root-cause.json), [canonical-readback.json](../../docs/reconciliation-actions-20261203/evidence/canonical-readback.json), [local-browser-progress.json](../../docs/reconciliation-actions-20261203/evidence/local-browser-progress.json), [source-release.txt](../../docs/reconciliation-actions-20261203/evidence/source-release.txt), [ui-phone-fix.txt](../../docs/reconciliation-actions-20261203/evidence/ui-phone-fix.txt), [local-browser-final.json](../../docs/reconciliation-actions-20261203/evidence/local-browser-final.json), [explicit-review-tests.txt](../../docs/reconciliation-actions-20261203/evidence/explicit-review-tests.txt), [root-explicit-review.txt](../../docs/reconciliation-actions-20261203/evidence/root-explicit-review.txt), [final-review-guards.txt](../../docs/reconciliation-actions-20261203/evidence/final-review-guards.txt).

84/84 focused regressions,14/14 frozen followups,6/6 source/shared checks,7/7 explicit-review component/source checks and12/12 local browser cases PASS. Production build/types and final7root checks PASS; canonical readback retained.

Local bounded acceptance complete; existing demo publication and hosted read-only confirmation pending.

Outstanding: Final exact-money/responsive/browser checks, root preservation and existing demo rollout. Existing empty historical snapshots require finance review/recovery of original evidence; no reconstruction or financial-history deletion is included.

## Scope history

2026-12-03: User requests repair of invoice-list500 and visible CRUD. Use existing issue/draft/correction/void workflows; issued invoices/verified ledger remain immutable rather than generic update/delete.
