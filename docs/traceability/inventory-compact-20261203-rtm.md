# Compact inventory workspace traceability — 3 December 2026

Existing commercial production NO-GO and native/provider/import/retention holds retained.

Implementation 5/5; verification 5/5; critical 1/1; route 1/1; gates 5/5; excluded 0. This is bounded web UX coverage, not whole-app production readiness.

| Requirement | Status | Gate |
|---|---|---|
| INV03-01 — Separate stock, vehicle manifests and movements into focused views with stable links and permissions | VERIFIED_COMPLETE | INV03-G01 |
| INV03-02 — Present compact truthful summaries, useful stock tables and scoped filters without competing sidebars | VERIFIED_COMPLETE | INV03-G02 |
| INV03-03 — Open stock, movement, gas, valuation, alerts and stock operations in accessible focused modals | VERIFIED_COMPLETE | INV03-G03 |
| INV03-04 — Preserve authoritative quantities, permissions, validation, drafts and manifest custody workflows | VERIFIED_COMPLETE | INV03-G04 |
| INV03-05 — Verify responsive/keyboard/error states locally and publish the reviewed existing demo with traceability | VERIFIED_COMPLETE | INV03-G05 |

## INV03-01 — Separate stock, vehicle manifests and movements into focused views with stable links and permissions

Priority: P1. Scope: Inventory web UX, existing manifest component in compact mode; no native builds, new providers or database migrations.

UI reference: User inventory screenshots and request, 3 December 2026. Route: /admin/inventory.

Implementation: `apps/web/components/inventory-workspace.tsx`, `apps/web/components/vehicle-manifest-panel.tsx`, `apps/web/components/business-centre.tsx`, `apps/web/components/workflows.tsx`, `apps/web/components/inventory-action-menu.tsx`, `apps/web/app/inventory-compact.css`.

Authoritative source: Existing inventory.workspace, inventory.movements, inventory.export, manifest.summary and governed stock operations.

Controls: Existing role/branch/session, stale-version, custody, cost evidence and sensitive-action checks remain authoritative; no invented quantities/valuations.

Executed IDs: INV03-VIEWS, INV03-LOCAL-MANIFEST. Negative cases: See critical INV03-04 boundary tests.

Evidence: [regression-final.txt](../../docs/inventory-compact-20261203/evidence/regression-final.txt), [component-final.txt](../../docs/inventory-compact-20261203/evidence/component-final.txt), [final-density-checks.txt](../../docs/inventory-compact-20261203/evidence/final-density-checks.txt), [local-browser-final.json](../../docs/inventory-compact-20261203/evidence/local-browser-final.json), [local-receipt-readback.json](../../docs/inventory-compact-20261203/evidence/local-receipt-readback.json), [build-and-root.json](../../docs/inventory-compact-20261203/evidence/build-and-root.json), [boundaries.json](../../docs/inventory-compact-20261203/evidence/boundaries.json), [preservation.json](../../docs/inventory-compact-20261203/evidence/preservation.json), [deployment-source.json](../../docs/inventory-compact-20261203/evidence/deployment-source.json), [publication.json](../../docs/inventory-compact-20261203/evidence/publication.json), [hosted-browser.json](../../docs/inventory-compact-20261203/evidence/hosted-browser.json).

51/51 focused regression cases; 7/7 current component cases; 14/14 final source/shared checks; 11/11 local browser cases and independent canonical receipt readback PASS. Web types and production build PASS. Existing demo READY,550 uploaded source files match;9/9 hosted read-only browser cases PASS.

Bounded inventory web UX verified locally and on the published client demo; no hosted stock mutations were submitted.

Outstanding: No remaining bounded web UX work. Physical native/device acceptance, providers, actual imports, retention and commercial production NO-GO remain governed by their existing matrices.

## INV03-02 — Present compact truthful summaries, useful stock tables and scoped filters without competing sidebars

Priority: P1. Scope: Inventory web UX, existing manifest component in compact mode; no native builds, new providers or database migrations.

UI reference: User inventory screenshots and request, 3 December 2026. Route: /admin/inventory.

Implementation: `apps/web/components/inventory-workspace.tsx`, `apps/web/components/vehicle-manifest-panel.tsx`, `apps/web/components/business-centre.tsx`, `apps/web/components/workflows.tsx`, `apps/web/components/inventory-action-menu.tsx`, `apps/web/app/inventory-compact.css`.

Authoritative source: Existing inventory.workspace, inventory.movements, inventory.export, manifest.summary and governed stock operations.

Controls: Existing role/branch/session, stale-version, custody, cost evidence and sensitive-action checks remain authoritative; no invented quantities/valuations.

Executed IDs: INV03-FILTERS, INV03-LOCAL-RESPONSIVE, INV03-LOCAL-DENSITY. Negative cases: See critical INV03-04 boundary tests.

Evidence: [regression-final.txt](../../docs/inventory-compact-20261203/evidence/regression-final.txt), [component-final.txt](../../docs/inventory-compact-20261203/evidence/component-final.txt), [final-density-checks.txt](../../docs/inventory-compact-20261203/evidence/final-density-checks.txt), [local-browser-final.json](../../docs/inventory-compact-20261203/evidence/local-browser-final.json), [local-receipt-readback.json](../../docs/inventory-compact-20261203/evidence/local-receipt-readback.json), [build-and-root.json](../../docs/inventory-compact-20261203/evidence/build-and-root.json), [boundaries.json](../../docs/inventory-compact-20261203/evidence/boundaries.json), [preservation.json](../../docs/inventory-compact-20261203/evidence/preservation.json), [deployment-source.json](../../docs/inventory-compact-20261203/evidence/deployment-source.json), [publication.json](../../docs/inventory-compact-20261203/evidence/publication.json), [hosted-browser.json](../../docs/inventory-compact-20261203/evidence/hosted-browser.json).

51/51 focused regression cases; 7/7 current component cases; 14/14 final source/shared checks; 11/11 local browser cases and independent canonical receipt readback PASS. Web types and production build PASS. Existing demo READY,550 uploaded source files match;9/9 hosted read-only browser cases PASS.

Bounded inventory web UX verified locally and on the published client demo; no hosted stock mutations were submitted.

Outstanding: No remaining bounded web UX work. Physical native/device acceptance, providers, actual imports, retention and commercial production NO-GO remain governed by their existing matrices.

## INV03-03 — Open stock, movement, gas, valuation, alerts and stock operations in accessible focused modals

Priority: P1. Scope: Inventory web UX, existing manifest component in compact mode; no native builds, new providers or database migrations.

UI reference: User inventory screenshots and request, 3 December 2026. Route: /admin/inventory.

Implementation: `apps/web/components/inventory-workspace.tsx`, `apps/web/components/vehicle-manifest-panel.tsx`, `apps/web/components/business-centre.tsx`, `apps/web/components/workflows.tsx`, `apps/web/components/inventory-action-menu.tsx`, `apps/web/app/inventory-compact.css`.

Authoritative source: Existing inventory.workspace, inventory.movements, inventory.export, manifest.summary and governed stock operations.

Controls: Existing role/branch/session, stale-version, custody, cost evidence and sensitive-action checks remain authoritative; no invented quantities/valuations.

Executed IDs: INV03-DETAILS, INV03-OPERATIONS, INV03-LOCAL-DETAIL, INV03-LOCAL-DRAFT. Negative cases: See critical INV03-04 boundary tests.

Evidence: [regression-final.txt](../../docs/inventory-compact-20261203/evidence/regression-final.txt), [component-final.txt](../../docs/inventory-compact-20261203/evidence/component-final.txt), [final-density-checks.txt](../../docs/inventory-compact-20261203/evidence/final-density-checks.txt), [local-browser-final.json](../../docs/inventory-compact-20261203/evidence/local-browser-final.json), [local-receipt-readback.json](../../docs/inventory-compact-20261203/evidence/local-receipt-readback.json), [build-and-root.json](../../docs/inventory-compact-20261203/evidence/build-and-root.json), [boundaries.json](../../docs/inventory-compact-20261203/evidence/boundaries.json), [preservation.json](../../docs/inventory-compact-20261203/evidence/preservation.json), [deployment-source.json](../../docs/inventory-compact-20261203/evidence/deployment-source.json), [publication.json](../../docs/inventory-compact-20261203/evidence/publication.json), [hosted-browser.json](../../docs/inventory-compact-20261203/evidence/hosted-browser.json).

51/51 focused regression cases; 7/7 current component cases; 14/14 final source/shared checks; 11/11 local browser cases and independent canonical receipt readback PASS. Web types and production build PASS. Existing demo READY,550 uploaded source files match;9/9 hosted read-only browser cases PASS.

Bounded inventory web UX verified locally and on the published client demo; no hosted stock mutations were submitted.

Outstanding: No remaining bounded web UX work. Physical native/device acceptance, providers, actual imports, retention and commercial production NO-GO remain governed by their existing matrices.

## INV03-04 — Preserve authoritative quantities, permissions, validation, drafts and manifest custody workflows

Priority: P0. Scope: Inventory web UX, existing manifest component in compact mode; no native builds, new providers or database migrations.

UI reference: User inventory screenshots and request, 3 December 2026. Route: /admin/inventory.

Implementation: `apps/web/components/inventory-workspace.tsx`, `apps/web/components/vehicle-manifest-panel.tsx`, `apps/web/components/business-centre.tsx`, `apps/web/components/workflows.tsx`, `apps/web/components/inventory-action-menu.tsx`, `apps/web/app/inventory-compact.css`.

Authoritative source: Existing inventory.workspace, inventory.movements, inventory.export, manifest.summary and governed stock operations.

Controls: Existing role/branch/session, stale-version, custody, cost evidence and sensitive-action checks remain authoritative; no invented quantities/valuations.

Executed IDs: INV03-RECOVERY, INV03-IDENTITY, INV03-MANIFEST-ACTION, INV03-SOURCE, INV03-RECEIPT-READBACK. Negative cases: INV03-RECOVERY, INV03-IDENTITY, INV03-SOURCE, INV03-MANIFEST-ACTION.

Evidence: [regression-final.txt](../../docs/inventory-compact-20261203/evidence/regression-final.txt), [component-final.txt](../../docs/inventory-compact-20261203/evidence/component-final.txt), [final-density-checks.txt](../../docs/inventory-compact-20261203/evidence/final-density-checks.txt), [local-browser-final.json](../../docs/inventory-compact-20261203/evidence/local-browser-final.json), [local-receipt-readback.json](../../docs/inventory-compact-20261203/evidence/local-receipt-readback.json), [build-and-root.json](../../docs/inventory-compact-20261203/evidence/build-and-root.json), [boundaries.json](../../docs/inventory-compact-20261203/evidence/boundaries.json), [preservation.json](../../docs/inventory-compact-20261203/evidence/preservation.json), [deployment-source.json](../../docs/inventory-compact-20261203/evidence/deployment-source.json), [publication.json](../../docs/inventory-compact-20261203/evidence/publication.json), [hosted-browser.json](../../docs/inventory-compact-20261203/evidence/hosted-browser.json).

51/51 focused regression cases; 7/7 current component cases; 14/14 final source/shared checks; 11/11 local browser cases and independent canonical receipt readback PASS. Web types and production build PASS. Existing demo READY,550 uploaded source files match;9/9 hosted read-only browser cases PASS.

Bounded inventory web UX verified locally and on the published client demo; no hosted stock mutations were submitted.

Outstanding: No remaining bounded web UX work. Physical native/device acceptance, providers, actual imports, retention and commercial production NO-GO remain governed by their existing matrices.

## INV03-05 — Verify responsive/keyboard/error states locally and publish the reviewed existing demo with traceability

Priority: P1. Scope: Inventory web UX, existing manifest component in compact mode; no native builds, new providers or database migrations.

UI reference: User inventory screenshots and request, 3 December 2026. Route: /admin/inventory.

Implementation: `apps/web/components/inventory-workspace.tsx`, `apps/web/components/vehicle-manifest-panel.tsx`, `apps/web/components/business-centre.tsx`, `apps/web/components/workflows.tsx`, `apps/web/components/inventory-action-menu.tsx`, `apps/web/app/inventory-compact.css`.

Authoritative source: Existing inventory.workspace, inventory.movements, inventory.export, manifest.summary and governed stock operations.

Controls: Existing role/branch/session, stale-version, custody, cost evidence and sensitive-action checks remain authoritative; no invented quantities/valuations.

Executed IDs: INV03-LOCAL-RESPONSIVE, INV03-LOCAL-THEME, INV03-SOURCE, INV03-ROOT-CHECKS, INV03-DEPLOY-SOURCE, INV03-PUBLISH, INV03-HOSTED-STOCK, INV03-HOSTED-MANIFEST, INV03-HOSTED-PHONE, INV03-BOUNDARIES, INV03-PRESERVE. Negative cases: See critical INV03-04 boundary tests.

Evidence: [regression-final.txt](../../docs/inventory-compact-20261203/evidence/regression-final.txt), [component-final.txt](../../docs/inventory-compact-20261203/evidence/component-final.txt), [final-density-checks.txt](../../docs/inventory-compact-20261203/evidence/final-density-checks.txt), [local-browser-final.json](../../docs/inventory-compact-20261203/evidence/local-browser-final.json), [local-receipt-readback.json](../../docs/inventory-compact-20261203/evidence/local-receipt-readback.json), [build-and-root.json](../../docs/inventory-compact-20261203/evidence/build-and-root.json), [boundaries.json](../../docs/inventory-compact-20261203/evidence/boundaries.json), [preservation.json](../../docs/inventory-compact-20261203/evidence/preservation.json), [deployment-source.json](../../docs/inventory-compact-20261203/evidence/deployment-source.json), [publication.json](../../docs/inventory-compact-20261203/evidence/publication.json), [hosted-browser.json](../../docs/inventory-compact-20261203/evidence/hosted-browser.json).

51/51 focused regression cases; 7/7 current component cases; 14/14 final source/shared checks; 11/11 local browser cases and independent canonical receipt readback PASS. Web types and production build PASS. Existing demo READY,550 uploaded source files match;9/9 hosted read-only browser cases PASS.

Bounded inventory web UX verified locally and on the published client demo; no hosted stock mutations were submitted.

Outstanding: No remaining bounded web UX work. Physical native/device acceptance, providers, actual imports, retention and commercial production NO-GO remain governed by their existing matrices.

## Scope history

2026-12-03: User authorizes compact inventory redesign separating manifests from stock and moving supporting information/actions to modals. Existing saved data, operational controls, native build hold and unrelated work preserved.
2026-12-03: INV03-01–05 verified for bounded web UX. Runtime fd6c98f deployed to existing client demo,550 uploaded source files matched,9 hosted read-only checks passed. Existing production/native/provider/import/retention decisions and predecessor coverage preserved; no native build/export or database migration.

4 December2026 audit metadata maintenance: JSON result prefixes identify recorded passing bounded gates; every prior result/status/coverage/hold remains. Phone negative descriptions retain explicit executable-ID mappings.
