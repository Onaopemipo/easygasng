# Driver vehicle gas readiness repair — 25 November 2026

Acceptance succeeded for EG-2026-75ADFA5D. The reported error comes from the canonical pickup/departure custody check, not from accepting the order. Read-only owner and driver API checks found verified payment, an acknowledged assignment and an active trip on SANDBOX QA VEHICLE E8ED8AE8, but zero loads for that driver's current trip. The only vehicle meter calibration expired21 November2026. Historical reconciled loads belong to different trips and do not satisfy this order.

The user explicitly chose to enter actual measured details. No hosted load, meter, qualification, order status, receipt or other business record was changed. Temporary diagnostic sign-in sessions were revoked. [Read-only evidence](evidence/hosted-readback.json) contains no passwords or tokens.

The native order detail now shows **Vehicle gas readiness**, separates acceptance from load receipt and explains the missing allocation before a failed departure submission. **Open vehicle gas load** opens Trip & custody with LPG selected. Its empty state explains who must issue the real measured load. **Refresh gas readiness** rechecks the current order/trip; stale, foreign, held, wrong-quantity and unconfirmed custody cannot enable departure. Reads time out after15 seconds and remain retryable. The canonical authenticated departure checks remain authoritative and unchanged.

Follow the [admin and driver operating steps](../user-manual/dispatch-setup.md#accepted-order-waiting-for-vehicle-gas-readiness): genuine meter renewal evidence if expired, measured load issue including this order, independent driver measurement/receipt, then refresh and start delivery. The12.5 kg order quantity is an allocation requirement, not a claim about actual vehicle contents or a starting meter reading.

## Executed verification

- [Five focused tests](evidence/readiness-tests.txt): distinct missing/issued/confirmed states; real native component interactions; old-order response isolation; retryable15-second timeout; canonical acceptance followed by blocked departure, independent load issue/receipt and successful departure on a disposable PGlite fixture.
- [25 regression tests](evidence/regression.txt), zero failures/skips. Includes the five focused cases; do not add overlapping counts. Existing acceptance, readable manifest, departure, refill, LPG HTTP and historical iOS evidence/source checks pass.
- [Native TypeScript](evidence/native-types.txt) passes.
- Actual iOS26.5 Expo Go preview connected to the Vercel demo: opened the assigned order, observed the new missing-load guidance and disabled departure, then followed **Open vehicle gas load** to the LPG empty-state instructions. [Saved accessibility observation](evidence/ios-load-guidance.txt). No receipt/departure/business mutation performed in this UI check.
- [Matrix validation](evidence/traceability.txt) records the phase traceability check.

[Reviewed source hashes](reviewed-source.json) preserve the earlier native source baseline. The historical simulator journey evidence remains historical; its hashes are not relabelled as a new full journey run. This repair verifies prerequisite guidance and canonical departure transitions, not another physical refill/photo/full-delivery run.

## Scope and remaining work

[Requirements matrix](../traceability/driver-load-readiness-rtm.md): three bounded software/guidance requirements verified; the actual hosted operational setup remains partial and in the denominator until the user enters genuine calibration/load measurements and the driver confirms receipt. The preview is running on port8086 with the existing driver signed in. No new binary, TestFlight upload, backend deployment or migration was performed. TestFlight0.1.0(5) remains unchanged.

Original DLOAD-01/02, IOSDRV-01–06 and SEAM-09 requirements and histories are preserved. Physical camera and signed-build acceptance, production NO-GO, provider activation, actual-import hold, retain-all and unrelated outstanding work remain unchanged.
