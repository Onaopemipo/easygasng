# Reconciliation repair and finance actions — 3 December 2026

An issued historical invoice with an empty saved snapshot caused financialDocument to reject an undefined subtotal and fail the whole document list. Canonical invoice reads and the finance summary succeeded. The list now retains incomplete documents in its counts and rows with Reconciliation required / Needs document review, without a fabricated amount or PDF; valid invoices/receipts remain available. Unexpected infrastructure/authorisation errors still fail normally. Issued snapshots are not rewritten.

Create invoice selects an existing uninvoiced order or service booking. Manage drafts opens the existing service draft editor with optimistic revisions and immutable history. Record overflow menus expose view/download and Correct / void invoice. Credit/debit/void proposals and decisions use existing verified, branch-scoped invoice APIs, exact naira/kobo and approval rules. Void uses the current canonical unpaid total. Receipts/payment-ledger entries remain outputs of verified payment workflows, with their history retained.

Source search is server paged, bounded, literal and finance scoped. Explicit finance view/manage denials protect source selection and management. Essential context IDs are not editable. Optional customer note input is removed while existing saved content is preserved. Unsaved drafts and pending submissions use shared modal guards. Embedded draft editing does not show an unnecessary password form; sensitive invoice issue/corrections use the existing Verify and continue flow when required.

## Evidence and limits

84 focused regressions,14 frozen followups and6 source/shared checks passed, alongside web types and the production build. Initial browser lifecycle tests and canonical database readback verified one synthetic issue,123kobo credit,849877kobo void and two saved service draft revisions, while preserving the850000kobo issued total and the legacy empty snapshot. These mutations were confined to a disposable loopback fixture; hosted acceptance will be read-only.

Final responsive/hosted rollout is pending. Existing empty historical snapshots still require finance review/recovery of original evidence. The implementation makes that deficiency visible and does not invent replacement documents. Existing commercial production NO-GO, native/provider/import/retention holds remain; no native build/export, migration or provider activation is included. See [traceability](../traceability/reconciliation-actions-20261203-rtm.md).
