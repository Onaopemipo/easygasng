# Address confirmation keeps the order open — 25 November 2026

The Orders modal used its general save-and-close callback after address coverage confirmation. This now passes an explicit keep-open option. Orders refreshes the scoped record in place; the selected order ID/key stays the same, so the confirmation success message and dialog state remain visible. Back to order returns to the same order; Close still dismisses it. A late refresh cannot reopen a closed modal or replace a different selected order.

Eight actual component/order regression checks (including the real Records parent, AdminOrderDetails and ConfirmDeliveryAddress), nine historical-source checks and web type checking passed. Existing role/branch/version/idempotency, payment, custody and assignment controls are unchanged. No backend/database/native code changed. Component API transport is synthetic; no hosted customer order was confirmed or changed during verification.

Published to the existing [client demo](https://easygas-client-demo.vercel.app), Ready deployment `dpl_Gzq7nMuvhBZMLVX3i6uEPNoqqZFT`. All 480 published source paths/hashes match the reviewed upload: 2 changed UI files, 478 retained, 0 additions/removals. Stable alias and API readiness verified. Direct candidate HTTP was protected by Vercel Authentication; authenticated CLI access returned ready/demo. The cloud Next build succeeded. No new native binary is needed.

[Component/order output](component-tests.txt), [source history checks](source-tests.txt), [web types](types.txt), [reviewed changes](reviewed-source.json), [exact-source release evidence](release.json), [phase traceability](../../../traceability/admin-order-modal-rtm.md). Original production NO-GO, native/physical/provider/accessibility, actual-import and retain-all holds remain.

Final [all-phase traceability validation](traceability.txt):2 passed,0 failures/skips.
