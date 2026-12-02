# Simple daily operation and finance recovery

Use the existing Dispatch Centre, Credits & Refunds and Financial Reconciliation. No extra dispatch console or automatic assignment is required.

## Delivery day

1. The office opens today's delivery day with the actual driver, vehicle and measured opening gas.
2. The office reviews the ready queue and assigns each order. The existing system reserves gas against today's vehicle. Add gas only when it has actually been loaded; capacity checks remain.
3. The driver uses the existing daily workflow to accept the office assignment, start delivery, record actual supply and complete the required delivery evidence/payment steps. A closed day or missing office assignment remains a hold.
4. The office reviews outstanding orders, cash and actual remaining gas before closing the day. Discrepancies use the existing review process. Do not change historical quantities to make a comparison match.

Office assignment remains under your control. Source/component tests preserve the simple daily path; this phase did not install a new driver app or qualify background GPS on a physical phone.

## Customer refund

1. Open the existing refund request and review its original order/service, eligibility and amount. Complete password verification when requested.
2. Approve an eligible online-payment refund. It appears as approved for provider processing; it has not yet been paid back. The customer receives no substitute purchase-wallet credit.
3. Read the provider status in the same modal. Pending/processing means wait. Unknown means investigate the original reference; never create a second request to “try again.” Failed/needs-attention requires provider/finance investigation.
4. An authorized finance user may use **Check provider status** after reviewing the provider record. The server reuses the same reference and completes the original request only after verified provider confirmation.

Provider processing is disabled in this local delivery. The visible disabled message is expected and preserves the approved request. Actual refunds need a separately authorized sandbox/provider acceptance step. Live payments/refunds remain unavailable. Mixed cash/online collections, wallet cash-out and processing-fee decisions need reviewed policy/allocation; do not promise a refund destination or fee return unsupported by the original records.

## Daily collection and bank comparison

1. In Financial Reconciliation, choose the correct branch, date window and payment purpose. Read gross, fee and net amounts separately. Unknown fees are not zero.
2. Use earlier/newer pages for more records. **Current-page CSV** exports the displayed page, not every collection in the window.
3. Choose **Compare a payout**, select the collections covered by the statement and enter the provider/bank references and exact received amount. Record any real adjustment and its reason; do not invent an adjustment to force zero variance.
4. Save the comparison after password verification. A discrepancy remains in history. Correcting it creates another review; the earlier evidence remains. Once matched, the selected collections cannot be allocated again.

“Matched” records a staff comparison against the entered statement. It does not prove provider settlement, create another receipt, increase revenue or fund a wallet. Actual bank evidence remains the finance authority.

## Messages and opt-outs

Keep outbound SMS/WhatsApp switches off until approved accounts, templates, sender policy and real delivery/opt-out acceptance are complete. An accepted/queued message is not a delivered message. A receipt updates only the matching original message. WhatsApp STOP cancels pending marketing/refill messages and disables those consents; repeated delivery of the same STOP is harmless. Transactional/security notifications continue under their existing policy.

## When something stops

- For an uncertain payment/refund, retain the original request/reference and ask finance to review it. Do not issue wallet money manually as a workaround.
- For a worker outage, an operator restarts the same supervised worker and reviews pending/unknown records. Durable jobs survive; a restart is not evidence that the provider has completed them.
- For restore, use the existing encrypted PostgreSQL backup tooling and an empty isolated target. Verify the backup and reconcile all canonical records before any approved cutover. Never overwrite an active database or restore beneath unresolved external payments.
- Keep private backup keys and provider credentials in operator secret management. The local rehearsal used synthetic records only.

[Implementation evidence and remaining acceptance](../completion-local-20261202/README.md) · [Traceability](../traceability/completion-local-20261202-rtm.md)
