# Admin trip closure and vehicle change

[Authoritative JSON matrix](dispatch-trip-rtm.json). Four requirements retained, four implemented and four verified; all four gates passed. Zero exclusions.

| Requirement | Implementation | Evidence / gate | Status |
| --- | --- | --- | --- |
| TC-R01 Admin end trip | dispatch-trip backend and dialog | TC-END, local manager browser / TC-G01 | Verified |
| TC-R02 Atomic vehicle replacement | locked old/new trip transaction | TC-CHANGE, TC-PG, owner browser / TC-G02 | Verified |
| TC-R03 Reconciliation and authority | canonical custody, version, password and scoped privilege guards | TC-CUSTODY, TC-RECEIVE, TC-AUTH / TC-G03 | Verified |
| TC-R04 UI, manual, publication | Dispatch controls, responsive modal, guides | TC-UI/BLOCKERS/RECOVERY/SOURCE, published checks and GitHub CI / TC-G04 | Verified |

[Executed focused suite](../dispatch-trip/evidence/focused.txt), [browser checks](../dispatch-trip/evidence/browser-local.json), [manual](../user-manual/dispatch-setup.md#end-a-trip-or-change-its-vehicle-as-an-administrator). Existing production NO-GO and unrelated holds remain. No mobile binary/export.

Published as `dpl_6QDX5NpX69rSJantsDAyzhUFQnNC` from `56aa6cbe952328cc66a3949bfb9e9b1645c88810`. [Exact-source GitHub validation](https://github.com/Onaopemipo/easygasng/actions/runs/45322557891) passed1267/1267 web tests,3/3 native dependency tests and build/types/audits; mobile export skipped. [Hosted checks](../dispatch-trip/evidence/stable-hosted.json), [source integrity](../dispatch-trip/evidence/source-integrity.json), [browser boundary](../dispatch-trip/evidence/browser-hosted.json) and [CI record](../dispatch-trip/evidence/ci.json). Hosted trips were not changed; positive operations used disposable fixtures.

## Approved password-policy scope revision — 3 December 2026

User-approved scope revision on 3 December 2026: password confirmation is now risk based. Routine vehicle metadata, reversible status, eligible dispatch, reconciled trips and other routine changes no longer require step-up. Safety/capacity, financial/access/privacy changes and discrepancy overrides retain confirmation. PWA03-01–05 and docs/password-confirmation-20261203/decisions.json map all original sites to implementation and executed evidence. Stable IDs, historical evidence, denominators and unrelated NO-GO/acceptance holds remain unchanged.

[Current risk-based matrix](password-confirmation-20261203-rtm.md). Historical rows above describe the original phase; this revision controls the current password policy.
