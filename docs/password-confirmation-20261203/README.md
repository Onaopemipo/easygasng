# Password confirmation audit — 3 December 2026

The complete baseline audit covers 488 web/native/shared TypeScript files, 85 server recent-verification gates and 86 client confirmation or credential surfaces. Every original site ID remains in [the decision register](decisions.json), including 14 removed/duplicate gates, 9 conditional gates and 62 retained sensitive gates. The current 489-source inventory includes the new shared policy and has 72 recent-verification call sites and 73 credential/confirmation surfaces. Gate counts are not workflow acceptance percentages.

| Routine changes without another password | Sensitive confirmation retained |
|---|---|
| Staff display names and driver availability | Invitations, account suspension/reinstatement, roles and privileges |
| Eligible vehicle assignment, destination confirmation, reconciled trip end/change | LPG suitability, approved LPG/product capacity, meter/qualification and compatibility sign-off |
| Unverified vehicle registry entry, name/fuel estimate, reversible inactive/restore changes | Actual safety-signoff changes compared with locked canonical vehicle data |
| Measured delivery-day start/add, order attachment, balanced close | Any closing-mass discrepancy still requires owner authority, reason and recent identity |
| Traceable stock receipt/transfer, count-sheet submission, protective quarantine, low-stock alert thresholds | Applied stock adjustments, releases, write-offs, recovery and financial approval |
| Inactive inventory/expense/invoice drafts | Issued invoices, financial corrections, credit/refunds, rewards value, cash verification and expense submission/payment |
| Editorial website content, related recommendations, SLA timing, readiness evidence intake | Legal/privacy/security policies, customer-data exports, consented testimonial publication and uncertain provider resend/reconciliation |

Existing sign-in/session revocation, role/branch/privilege controls, qualification, customer consent, approval snapshots, audit logs, version/locking and idempotency checks remain. No database migration or live configuration rewrite is needed. Known low-risk settings use canonical database operation metadata; client-supplied flags cannot opt out of step-up. Unknown protected definitions remain protected. Stored approval snapshots and historical decisions are not rewritten.

Web forms rely on the existing explicit server-driven verification dialog for sensitive changes; routine fields never request a blanket password. Cancelling keeps entries and does not submit a mutation. An inactive draft clears any challenge inherited from a prior sensitive submission. Native source removes unrelated quotation-review password cards and removes identity forms from name-only technician editing. Existing password-change, privacy, financial, safety and explicit recovery forms remain.

Local acceptance includes 5 policy/real-service tests, 34 source/audit/trace checks, web production build and web/native type checks. The complete regression executed 1,659 cases with PostgreSQL concurrency enabled and zero skips: 1,645 initially passed, while 14 obsolete assertions or dependency-setup failures were resolved in 159 passing rerun cases. Both the initial log and all clean reruns are retained in [regression evidence](evidence/regression-summary.json). Eight actual browser cases verify a routine vehicle rename, retained capacity challenge, measured gas addition, retained variance challenge, cancelled draft preservation, balanced close, SLA save and 390px phone layout. Hosted publication and final preservation evidence remain pending.

The baseline scan is reproducible with `node scripts/audit-password-confirmations-20261203.mjs docs/password-confirmation-20261203/baseline-inventory.json dca1649189cd86e006c1879ff490310180a47bd8`; current scanning uses the same script without a commit argument. Baseline and exact application-source manifests are sealed and tamper tested. Historical source manifests stay intact and resolve through a bounded successor; the native allowlist gains only the two reviewed source files.

[Traceability matrix](../traceability/password-confirmation-20261203-rtm.md). This user-approved risk-based policy supersedes blanket password rules in FVERIFY-01/03, DV-R02, TC-R01 and applicable SVERIFY workflows; all stable IDs and historical evidence remain. Existing production NO-GO, provider, physical/native acceptance, actual-import and retain-all holds remain. No iOS/Android binary, export or installation is authorised or performed. Native UI rollout into distributed binaries requires a future separately authorised build.

Executed text logs have trailing whitespace and terminal carriage returns normalized for Git; test outcomes and error details are retained. Raw originals remain in the private local scratch folder.
