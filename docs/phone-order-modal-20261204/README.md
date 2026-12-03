# Phone order modal repair — 4 December2026

The customer lookup already accepted public IDs. The recipient-phone default incorrectly fell back to the lookup text when profile contact_phone was absent, ignoring the saved delivery address phone. The form now tries normalized default-address phone, profile phone, and a valid phone search; otherwise it requires an explicitly entered recipient phone. IDs never become phone defaults. Unmatched ID searches cannot provision a customer with the ID as a phone.

The existing modal now has a focused customer search, one selected-customer card, compact delivery/order sections, relevant required fields for gas/products/mixed orders, and a sticky server-quote review footer. Opening a new order clears earlier search/error state. Pending forms retain the shared modal close lock and dirty forms use the existing discard confirmation. Optional notes remain removed; empty instructions stay empty instead of becoming the string null.

Authoritative lookup, branch scope, confirmed coverage, canonical quote versions, idempotency and prepayment/link/dispatch guards are unchanged. No new database schema, credentials, provider activation, messages or native builds. One disposable local order was created for acceptance; hosted acceptance is read-only.

See [matrix](../traceability/phone-order-modal-20261204-rtm.md) and evidence. Existing whole-app web CI failure, historical invoice recovery, production NO-GO, native/device/provider/physical/import and retention holds remain separate and unchanged.

Published runtime5dc00c82 to the existing client demo, deployment dpl_7j4gU5rBfqxvnZWxqJ9stnRKC3ZP. All554 uploaded source files matched; only three approved application paths changed. Hosted ID/no-phone/phone-search and responsive acceptance passed without creating hosted orders or sending messages. Current full CI is still running; prior whole-app NO-GO is unchanged.
