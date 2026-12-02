# Local-first completion continuation — 2 December 2026

This phase implements and tests further development without hosting changes or live providers. It preserves one vehicle, office-controlled assignment, the existing customer/order/service/stock systems, all retained requirement denominators, production **NO-GO**, the actual Excel-import hold and retain-all instruction. No iOS/Android build, export, signing, installation or store upload was performed. Native changes are source only.

[Requirements and acceptance](../traceability/completion-local-20261202-rtm.md) · [Operating guide](../user-manual/local-completion-20261202.md) · [Exact application changes](source-changes.json)

## Implemented behavior

### Original-provider refunds

Existing Credits & Refunds now approves eligible provider-funded order/service principal refunds into durable provider jobs. The existing request, role/branch, refund eligibility and recent-password controls remain authoritative. No parallel refund ledger, automatic purchase-credit substitute or new customer account is created. Full/partial allocations reserve original verified principal once; mixed/unmatched payment rails fail closed for finance review. Processing charges are excluded from the implemented principal refund allocation.

The test-only adapter looks up the original reference before creation. A lost response, worker restart, expired lease or HTTP409 is recovered using that reference. A lease token prevents an older worker from overwriting a replacement worker's result. External requests run outside database transactions. A request becomes completed only after every allocated provider leg verifies as processed with the exact original transaction, reference, test domain, NGN and amount. Failed, needs-attention and unknown outcomes retain the request and its history. Verified receipts and payment postings remain immutable. A failed-service refund does not certify successful work or rewrite its report.

The existing modal shows provider states and a privileged, reauthenticated status check. Errors remain visible inside the modal. Customer web/native source wording now distinguishes original-provider refunds from eligible purchase-credit refunds. Provider processing is **OFF** by default and accepts test keys only; local tests inject a synthetic provider and do not move money. Actual merchant acceptance and approved fee/refund/liability policies remain gates. Wallet-funding cash-out, chargeback/reversal liability decisions and mixed-rail allocation are not silently implemented as refunds.

### Collections and payout review

Financial Reconciliation uses scoped GET reads, stable date/id cursors, bounded pages and exact kobo formatting. Following all cursors reaches every record in the filtered window; totals cover the full window, while CSV explicitly covers the current page. Missing provider fees remain unknown.

“Compare a payout” opens a focused dialog. Finance selects unallocated verified collections and records statement references, exact received amount, a documented adjustment and the comparison reason. Discrepancies remain visible; a corrected immutable review can subsequently match. A matched payout allocates each posting once. Branch locking, case-insensitive reference uniqueness and replay keys prevent duplicate allocation. This comparison does not create sales, wallet money or a verified bank/provider settlement. Actual bank statements and provider settlement acceptance remain external gates.

### Messaging contracts and recovery

WhatsApp authentication uses the original six-digit code in both the approved template body and copy-code button. The SMS delivery-receipt endpoint verifies the raw bounded payload signature before database access, matches the original recipient/message, and deduplicates immutable observations. Delayed failure/sent events cannot downgrade confirmed delivery/read evidence.

Signed WhatsApp STOP messages are consumed once by opaque provider event ID, including unknown recipients. Replaying an earlier STOP cannot revoke a later explicit opt-in. Marketing/refill consent and pending-message cancellation use the existing tables; message bodies and recipient phone numbers are not added to receipt audit rows. Existing campaign draft/approval/cancel/consent/quiet-hour logic remains. Live sender/template/receipt and SMS inbound opt-out contract acceptance remain incomplete; outbound activation switches stay OFF.

### One-vehicle and operational recovery

The normal driver source path uses today's canonical office assignment and daily gas reservation; legacy custody fixtures are marked explicitly. It waits for office assignment, handles closure and does not open legacy load/GPS tools to progress. Existing routing, service exceptions, material recovery, CRM and native operation identity tests are retained.

A real disposable PostgreSQL rehearsal stops/restarts the actual worker, sends SIGTERM, and creates/verifies/restores an authenticated encrypted backup into an owned empty target. All164 canonical table hashes match, including approved-but-unprocessed refund recovery records. Wrong keys, active/nonempty targets and unprivileged table access are rejected. This is local tooling acceptance; off-site retention/PITR, production grants, measured commercial RPO/RTO, supervision/alerts and an actual hosting recovery drill remain open.

## Verification and evidence

- Browser: [six recorded cases](evidence/browser-acceptance.json), including one-kobo discrepancy, corrected match with retained history, disabled provider recovery feedback and390×844 dialogs. Payout dialog has4px internal scroll range; no document overflow or visible control clipping was observed. This is local authenticated web acceptance, not hosted/native acceptance.
- Contract/security/workflow checks: named tests and executed logs are mapped per requirement. [Final regression](evidence/full-regression.txt), [web build](evidence/web-build.txt), [web types](evidence/typecheck.txt), [native source types](evidence/native-source-typecheck.txt), [messaging](evidence/messaging-final.txt), [operational rehearsal](evidence/operational-recovery-tests.txt), [restore comparison](evidence/restore-comparison.json).
- Earlier failures/interrupted runs remain as evidence. `baseline-tests.txt` ran while the working tree was changing and is not a pristine baseline. Interrupted full-run logs are not final acceptance. Historical proofs were not overwritten to manufacture passes: an exact committed-predecessor continuation and tamper tests advance only the32 authorized application paths. Legacy custody component fixtures now explicitly select their retained legacy path.
- Root branch/index, original files, private configuration and prior native artifacts are accounted for in [preservation evidence](evidence/preservation.json). Existing user work remains unstaged and uncommitted.

## Migration and operation

Migration087 is additive: refund approvals/observations and payout reviews/items, immutable histories, uniqueness, forced RLS and trusted-server-only grants. Bootstrap, migrator and schema readiness are at087. Only owned disposable local fixtures were migrated in this phase. No hosted/shared database was changed or backfilled.

Keep `EASYGAS_PAYSTACK_REFUNDS_ENABLED=false`. A future authorized sandbox rehearsal requires the existing validated Paystack test configuration plus the explicit refund switch. `TERMII_WEBHOOK_SECRET` is server-only; do not put keys in chat, mobile source, receipts or screenshots. Provider contracts were reviewed against [Paystack refunds](https://paystack.com/docs/api/refund/) and [Termii events](https://developers.termii.com/events-and-reports); injected fixtures do not prove real delivery or bank settlement.

For a later authorized rollout: take and verify an encrypted backup, review/apply087 with the existing migrator, verify runtime grants/RLS/readiness, restart the supervised worker and reconcile pending jobs before enabling any sandbox provider. Do not use a live key; this adapter deliberately does not support live activation.

Rollback is data retaining: disable new refund processing, stop new actions through existing release controls, retain jobs/observations/reviews and investigate by original reference. Do not drop087, delete refund history, create replacement requests for uncertain outcomes or restore an old database beneath external financial effects. A code rollback must still understand/hold pending refund rows and payout allocations.

## Remaining scope

All prior11 E2E areas,18 Paystack requirements/82 scenarios/26 gates,14 production-release requirements, native feature leaves and earlier matrices remain in scope. This local phase does not turn bounded fixture passes into whole-project completion.

Outstanding work includes official refund/messaging/road-provider contracts and acceptance, approved merchant fee/refund/chargeback/liability and operating policies, SMS inbound opt-out acceptance, representative all-role/business/safety/accessibility/scale journeys, full native offline snapshot/recovery and physical lifecycle acceptance, approved historical-data reconciliation/import, and final commercial hosting/security/monitoring/restore/release sign-off. Unfinished source/UX/acceptance work remains labelled partial; unavailable hosting does not explain every gap. New native builds remain deferred by the user's instruction.

## Final execution result

The full real-PostgreSQL-enabled regression executed **1611 tests:1610 passed,1 failed,0 skipped**. The sole failure was `VEH30-SOURCE`, whose expected historical finance-privilege hash had not advanced through the newly authorized exact source continuation. That test expectation was corrected while retaining committed predecessors, unknown-hash refusal and immutable old manifests. The affected source/tamper rerun is **4/4 passed**. No application behavior changed after the broad run for this correction, and no test failure remains unresolved. These focused tests overlap the1611 denominator; they are not four additional unique checks. The original full-run failure log remains intact.

Web production build, web TypeScript and native-source TypeScript pass. Local browser6/6 cases pass. No native binary/export/install/store upload or hosted/provider activation occurred. [Final acceptance with hashed source logs](evidence/final-acceptance.json) records both the original broad result and the focused resolution; it does not describe the broad run as zero failures.


## Subsequent offline continuation — 2 December 2026

[OFF02 implementation and execution](../offline-local-20261202/README.md) and [matrix](../traceability/offline-local-20261202-rtm.md) supersede the preceding offline-engineering outstanding item. Encrypted session-bound assignment notes, a read-only cold-start entry, paged draft review, whole-job review holds and receipt-first reconnection are implemented and tested locally. LOCAL02-05/E2E-04 remain partial for actual installed-device storage, background, process-death, camera and lifecycle acceptance. No new native binary was built or installed.

Additional local acceptance exercises505 synthetic in-app recipients across worker batches, consent changes, quiet hours, branch changes, cancellation and deduplication; collections acceptance creates206 actual synthetic payment postings across report pages. Fixtures do not replace official channel/provider, independent business/safety, assistive, representative operational or production-scale acceptance. SMS inbound opt-out still needs an agreed provider contract. Original IDs, denominators, actual-import and retain-all holds, and production NO-GO are preserved. Historical execution records above remain unchanged; current execution evidence is recorded in OFF02.
