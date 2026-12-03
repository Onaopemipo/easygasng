# Vehicle CRUD traceability — 30 November 2026

[Machine-readable matrix](vehicle-crud-20261130-rtm.json) · [Implementation and release evidence](../vehicle-crud-20261130/README.md)

| ID | Requirement | Status |
|---|---|---|
| VEH30-01 | Create/read/edit with focused vehicle modals | Verified |
| VEH30-02 | Admin or explicit branch-scoped privileged management | Verified |
| VEH30-03 | Recoverable delete/restore; open day/trip/custody protections | Verified |
| VEH30-04 | Exact-source existing-demo release and workspace preservation | Verified |

4/4 implemented;4/4 verified;2/2 critical verified;2/2 routes verified;4/4 gates passed;0excluded. Final root integration passed19checks and web types, preserving8206original inputs with8183unchanged outside this phase and the original branch/index unchanged. Runtime7ac31ae;535uploaded files match.1497regression cases,4tamper checks,34focused checks and candidate/stable7each pass; actual Admin and local privileged-user browser acceptance recorded.

Delete removes active use by setting the existing active flag; Edit can restore it. Vehicle branch remains fixed to preserve historical relationships. No permanent purge, new migration, environment change or native build. All earlier production NO-GO, provider/hosting, physical/signed/offline, import and retain-all holds remain unchanged.

## 3 December continuation

[VC03](vehicle-capacity-20261203-rtm.md) adds visible primary-cell actions, explicit Restore and a direct daily-to-Vehicles link. Existing canonical CRUD and idle-only capacity safeguards are retained and retested. Local changes are not yet rolled out to the hosted demo; original VEH30 release evidence, IDs and production holds remain.

## Approved password-policy scope revision — 3 December 2026

User-approved scope revision on 3 December 2026: password confirmation is now risk based. Routine vehicle metadata, reversible status, eligible dispatch, reconciled trips and other routine changes no longer require step-up. Safety/capacity, financial/access/privacy changes and discrepancy overrides retain confirmation. PWA03-01–05 and docs/password-confirmation-20261203/decisions.json map all original sites to implementation and executed evidence. Stable IDs, historical evidence, denominators and unrelated NO-GO/acceptance holds remain unchanged.

[Current risk-based matrix](password-confirmation-20261203-rtm.md). Historical rows above describe the original phase; this revision controls the current password policy.


3 December 2026 form-simplification scope continuation: ancillary entry and routine note controls are removed while essential/conditional decisions remain. Current source and executed evidence are in [FORM03](forms-required-only-20261203-rtm.md). Historical IDs, denominators, results and production/native/provider holds are preserved.
