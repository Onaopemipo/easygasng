# Reward customer selection and branch assignment

The points adjustment form now finds customers by name or public `EGC-…` ID, requires explicit selection, and shows the selected name and public reference. The server continues to use the internal UUID automatically. New adjustments start without a previously selected customer.

For a customer without a branch, the Business Owner can choose an active branch in this form. The proposed branch and points are applied in the same approved database transaction. Neither is saved on selection, draft creation or first approval. Existing customer branches are retained; selecting a customer in another branch loads that branch's current setting/version. Existing draft revisions retain their original scope. Finance remains restricted to its own existing branch customers.

The canonical server validates active customer/commercial identity, canonical public ID, active branch and initial assignment authority at proposal/revision/submission and activation. Activation locks the customer, rejects changed branch/status, uses the existing unique adjustment reference and audits branch assignment. A points-ledger failure rolls back branch assignment and its audit. Independent approvals, recent verification and staff privilege revocation remain in force; points corrections do not qualify for routine Owner automatic approval. No wallet money is created.

## Executed verification

- Five isolated PostgreSQL-compatible backend cases cover name/public reference search, duplicate names, minimal fields, role/scope/input denials, draft/edit/submit, independent approvals, initial branch assignment plus credit, legacy UUID compatibility, idempotency, stale identity and atomic rollback.
- Two real React form/component cases cover explicit selection, readable review, branch switching with the correct current version, failures/retry and preservation of the last valid selection.
- Focused regression: **57 passed, 0 failed, 0 skipped** across rewards, approvals, settings and staff privileges. Web types and the final isolated production build pass.
- Candidate and stable hosted reports, exact source verification and actual desktop/mobile browser acceptance are recorded in [evidence](evidence/) and the [matrix](../traceability/reward-customer-selection-rtm.md).

## Release boundary

Live demo: [EasyGas settings](https://easygas-client-demo.vercel.app/admin/settings), deployment `dpl_EVSPwu24SrTF5qKMvV9LudVHANis`. Final desktop/mobile screenshots were visually inspected after repairing the first iteration. The two matrix/release validation cases also pass.

The bounded demo release uses the previously published 484-file source, changes nine existing files and adds two files. All 486 uploaded source SHA-1 hashes match the reviewed archive, with 475 files unchanged. Unrelated working-tree authentication/native changes are excluded. No schema, environment or mobile binary changes are needed.

Hosted verification only searches/reviews GY and exercises rejected requests. It does not assign GY a branch or credit points. API/browser verifier sessions are revoked after use. The entire approval-and-credit journey uses isolated synthetic customers locally.

## Use and rollback

See [customer reward points](../user-manual/customer-reward-points.md). Refresh the demo before using the new form.

The previous demo deployment is `dpl_CAgfuKXXYG2uHdGsMUFcNM4aqgK2`. Re-promoting it reverts the UI/API change without altering customer balances or branch assignments already approved. Such approved records are historical business records and must not be silently undone; use the governed correction process if necessary. After saving any new-format adjustment, prefer a forward fix: an older release does not understand the public-reference/initial-branch fields and cannot activate those pending requests. Preserve them and arrange a reviewed replacement if rollback is essential; do not rewrite history.

Production NO-GO, test-only payment/provider, physical, signed-native, historical import and retain-all decisions remain unchanged. Existing branch transfers are outside this initial-branch setup flow.
