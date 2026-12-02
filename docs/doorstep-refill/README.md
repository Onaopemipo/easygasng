# Corrected doorstep tanker-refill workflow

**Current phone-payment amendment:** every phone order, including a fee-free same-visit extra, now requires customer profile/address confirmation and verified prepayment before assignment. Earlier phone-COD/immediate-extra-assignment statements below are historical. See the [PPAY guide](../user-manual/phone-order-payments.md) and [current matrix](../traceability/phone-order-payments-rtm.md). Self-service COD and prior evidence/holds remain.
Approved scope correction, 25 November 2026: the business sells gas dispensed at the customer's address from a vehicle tank. It does not register or inspect the customer's cylinder.

The implementation removes that mistaken prerequisite from bulk dispatch, separates shared order preparation from driver readiness, supports acknowledged preloaded tanker stock and uses actual dispensing plus a current-visit photo to complete pure gas refills. Approved branch COD can be collected at delivery and independently reconciled afterwards. Same-visit extra orders retain the same driver/trip, zero additional delivery fee and independent gas/photo/payment records.

Separate company empty-cylinder product controls and historical customer-cylinder records remain. Meter qualification/calibration, load acknowledgement, exact mass, assigned driver/branch/trip, refunds/partial-payment handling, physical stock conservation and independent returns remain enforced. The legacy supplementary-invoice execution API is retained for historical obligations; the supported simple extra-gas entry is **Extra order for this visit**.

[Operator manual](../user-manual/doorstep-gas-refills.md) · [Readable matrix](../traceability/doorstep-refill-rtm.md) · [Machine-readable matrix](../traceability/doorstep-refill-rtm.json).

Local connected tests use synthetic orders, cash, photos and gas only. No real cylinder inspection, delivery, payment, customer email or provider transaction is claimed. Native source changes do not create or upload a mobile binary. Existing production NO-GO and import/retain-all decisions remain.

Published to the [existing demo](https://easygas-client-demo.vercel.app) as READY `dpl_GBXbcfUUcSWzEYsU2cnpGoCVWAUy`. Actual463-file remote archive, original business-state preservation, role checks and live owner assignment UI verified.1311 regressions pass before the final help-copy edit;15 targeted tests/build/types pass afterwards. Only that copy file differs from the fully-tested first candidate. The revised native-device journey remains unverified in DRF-06; no new mobile binary is claimed. See [release evidence](evidence/release-verification.json).
