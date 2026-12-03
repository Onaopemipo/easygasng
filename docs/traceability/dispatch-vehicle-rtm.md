# Direct Dispatch vehicle assignment

All four approved requirements and gates are verified; zero exclusions.

| Requirement | Gate | Status | Evidence |
| --- | --- | --- | --- |
| DV-R01 Direct admin trip creation | DV-G01 | VERIFIED_COMPLETE | Real trip, optional availability, driver snapshot, atomic negative cases |
| DV-R02 Simple accessible Dispatch form | DV-G02 | VERIFIED_COMPLETE | Owner/manager, phone/tablet/dark, password/retry/dirty, both blocker shortcuts |
| DV-R03 Security and concurrency | DV-G03 | VERIFIED_COMPLETE | Wrong roles/branches, revoked authority, release-off, independent PostgreSQL races, original final guards |
| DV-R04 Manual, traceability and rollout | DV-G04 | VERIFIED_COMPLETE | 48 focused/two security checks, six local/four hosted UI cases, 450-file source proof and 1,257 full CI regressions |

[JSON matrix](dispatch-vehicle-rtm.json) maps actual sources, controls, test IDs and outstanding work. [Report](../dispatch-vehicle/README.md), [manual](../user-manual/dispatch-setup.md). Original production NO-GO and unrelated native/provider/physical/import/retain-all holds remain.

[Full CI 45312122235](https://github.com/Onaopemipo/easygasng/actions/runs/45312122235) passes at test/inventory-only `e6d8af0`; all 450 application files equal Ready deployed `99fd4d0`. Final documentation/evidence changes require no further deployment or mobile binary.

## Approved password-policy scope revision — 3 December 2026

User-approved scope revision on 3 December 2026: password confirmation is now risk based. Routine vehicle metadata, reversible status, eligible dispatch, reconciled trips and other routine changes no longer require step-up. Safety/capacity, financial/access/privacy changes and discrepancy overrides retain confirmation. PWA03-01–05 and docs/password-confirmation-20261203/decisions.json map all original sites to implementation and executed evidence. Stable IDs, historical evidence, denominators and unrelated NO-GO/acceptance holds remain unchanged.

[Current risk-based matrix](password-confirmation-20261203-rtm.md). Historical rows above describe the original phase; this revision controls the current password policy.
