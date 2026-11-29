# Extra orders during the same customer visit

Original same-visit feature published to the existing client demo on 25 November 2026. Doorstep workflow correction release status is recorded separately in the [current matrix](../traceability/doorstep-refill-rtm.md). [Release evidence and limits](../same-visit-orders/README.md).

Dispatch supports several orders on one driver's trip. A driver already fulfilling an order is not automatically unavailable. Availability, vehicle capacity, current qualifications, payment and acknowledged custody are still checked for every order.

## Assign an ordinary order

Open the order and choose **Assign driver**. **1. Order preparation** shows the order's shared blocker once. Use **Confirm address coverage** or **Review payment & invoice** to open that exact action. A coverage/payment problem is not repeated under every driver.

**2. Driver readiness** shows available suitable-trip drivers first, including their active order count. Driver-specific availability/vehicle problems stay under **Blocked drivers**. Finish order preparation, return to assignment and **Refresh eligibility**, then select the driver. The server rechecks all controls when saving.

## A customer calls for more goods while the driver is on the way or with them

1. Open the **original assigned or out-for-delivery order** in Orders. Choose the visible **Extra order for this visit** button.
2. Confirm the displayed customer, address and driver. These come from the original order and cannot be changed in this form. The same active vehicle trip is required.
3. Select extra products and quantities and/or gas/cylinder capacity. Enter the customer's request/reason. There must be sufficient independently acknowledged, saleable vehicle stock or measured LPG buffer. If not, arrange the genuine loading and independent acknowledgement first; the system does not promise unavailable goods.
4. Choose **Review extra order**. Review the new goods total and **Additional delivery: ₦0**. The original order, its delivery fee and any payment/invoice are unchanged. This creates a separate order, not an edit to a paid order.
5. Choose **Create extra order · no delivery fee** once. Send its private payment link. The customer confirms details and pays before assignment; the extra stays Placed and unassigned until verified payment. The server then assigns it to the original driver if current checks pass. Otherwise the paid order stays available for Dispatch review; resolve the stated blocker without collecting twice.
6. The driver refreshes their existing workspace, acknowledges the new assignment and completes its own pickup/arrival, current proof and payment record. Pure gas refills use dispensing and a fresh photo without a confirmation code; product orders retain their own code.

Each extra phone order requires its own verified payment **before assignment**, even while the driver is already with the customer. Staff cannot debit the customer's wallet or spend rewards from this form. The approved COD exception for self-service orders does not apply to any phone order. See [phone-order payments](phone-order-payments.md). A recorded collection remains distinct from verified funds. The demo's disabled email/SMTP and sandbox-only payment restrictions remain separate dependencies.

For doorstep gas refills the business does not register or inspect the customer's cylinder. Record actual kilograms dispensed from the tanker and a fresh photo. Current business-confirmed address coverage can carry over for the same unchanged destination. [Corrected doorstep workflow](doorstep-gas-refills.md).

A new order reserves from the existing acknowledged vehicle manifest/buffer. It does not reserve those same units twice as depot stock. Empty cylinders retain their exact inspected vehicle serials. Actual handover consumes the reservation once; safe cancellation returns an unpicked reservation to the vehicle, and independently received failed-delivery returns stay in the custody history.

## Boundaries and end of shift

The fee waiver applies only to the original customer's unchanged address and visit, using the same driver and active trip. A completed/cancelled original order cannot start a new free visit. An extra order already created while the visit was active can still be finished after the original delivery, while its original trip remains active. Start additional requests from the original order, not from another extra order.

A different customer, address, driver/trip or delivery slot needs the normal separately priced delivery workflow. Same-visit orders cannot be moved to a new slot. Resolve linked extras before changing the original driver. Safe failure/return/cancellation and independent finance controls remain in effect.

One linked visit consumes one delivery stop/window allowance; vehicle gas/payload and actual stock still include all extra quantities. Every live linked order must be completed or safely resolved before the trip can end or change vehicle. Product manifests, LPG remainder, held returns and finance records retain their existing independent reconciliation.

If a create request times out, retry the same reviewed details; its request identity prevents a duplicate order/fee. Changing the items or using stale prices/visit/custody requires a new review. Do not create another ordinary order to retry an uncertain save.

[Implementation, evidence and release status](../same-visit-orders/README.md) · [Traceability](../traceability/same-visit-orders-rtm.md). This web change creates no mobile binary; existing driver apps consume the normal multiple-order queue. Commercial production, physical and provider acceptance holds remain.
