# Doorstep gas refills

Corrected business workflow, 25 November 2026. This guide supersedes earlier instructions requiring the business to register or inspect a customer's refill cylinder. Historical records remain; separately sold empty-cylinder products retain their own inventory controls.

## A normal gas order

1. The customer calls the business. In **Orders → Create phone-assisted order**, select the customer, their delivery address and requested kilograms of gas. Review the price and delivery fee, then place the pending phone order and send its private payment link. The customer confirms basic profile/address and pays; server-verified payment confirms the order. Customers may also use self-service checkout. See [phone-order payments](phone-order-payments.md).
2. Accept and prepare the order. Confirm the actual address is within the branch's approved coverage. Every phone order requires verified prepayment. A branch's approved cash-on-delivery exception applies only to its eligible self-service orders. Do not create a cylinder record or complete a cylinder inspection to clear Dispatch.
3. In **Deliveries**, assign an available driver to a suitable branch vehicle using **Assign vehicle to driver**, if they do not already have an active trip. Enter the actual starting odometer and your own password. Open the order's **Assign driver**, refresh eligibility, select a ready driver and confirm. A driver already handling another order can take another eligible order.
4. Gas already on an acknowledged active tanker is available for incoming orders. The order reserves that tank's spare gas once. Assign the driver operating that tanker; its gas cannot be silently transferred to another driver's vehicle. If depot stock was reserved first, assignment can transfer that reservation to the driver's acknowledged tank buffer without reserving it twice. Otherwise, authorised operations issues the actual load to the active trip and the driver acknowledges the measured load and starting meter reading.
5. The driver acknowledges the assignment, confirms pickup of the allocated gas, starts delivery and records arrival at the customer's address.
6. Fill the customer's cylinder with the ordered amount. Record the actual final cumulative meter reading in the order's **Vehicle LPG** controls. The change from the previous reading must equal the ordered mass. The app records actual dispensing, not a customer-cylinder inspection.
7. Take and upload a photo of the completed refill, with consent and a relevant description. Avoid faces and home interiors. Use fresh evidence for this order and this visit, after dispensing.
8. For an unpaid approved **self-service** COD order, confirm **I actually collected … in cash** only after receiving the full displayed amount. Confirm that the full gas quantity was supplied, then choose **Complete refill**. A pure gas refill does not ask for a customer confirmation code. Separately sold product deliveries retain their existing handover-code workflow.

A successful save marks the order delivered. An upload alone does not complete it. If the network fails, refresh/retry the same operation; do not assume it succeeded. The server checks the current order, driver, trip, gas quantity, photo and payment policy again.

## A customer requests more while the driver is on the way or with them

Open the original assigned/in-transit order and choose **Extra order for this visit**. Review the same customer, destination, driver and active trip. Select the additional kilograms and review **Additional delivery: ₦0**. Create the separate extra phone order, send its payment link and wait for verified customer payment. It is then assigned to the original driver when all current checks pass; have the driver acknowledge it. It uses acknowledged spare tanker gas and has its own dispensing, photo and payment record. Current business-confirmed coverage can carry over for the unchanged destination. No cylinder registration or inspection is required. See [same-visit orders](same-visit-orders.md).

## Reconciliation and trip end

**Collected** means the driver reported actual cash. It does not mean finance verified it. A different authorised finance account reviews the cash receipt and independently reconciles it. Existing partial payments, refunds, changed invoice obligations or a mismatched collection need finance review; never collect the full amount again merely to clear a warning.

At the end of the trip, the driver declares the actual remaining LPG. An independent authorised receiver records the measured return, including a genuine zero remainder. Resolve all active orders and held product/LPG custody before **Deliveries → Manage trips → End trip** or **Change vehicle**. Enter actual odometer readings and your own password. Customer-cylinder records are not part of this reconciliation.

## Resolve common blockers

| Blocker | What to do |
| --- | --- |
| No available driver / active suitable vehicle trip | Assign a vehicle from Dispatch and confirm actual on-duty availability. |
| Gas is reserved on another tanker | Assign that tanker's driver, or reconcile the existing gas custody before moving the order. |
| Insufficient gas | Load and independently acknowledge genuine additional stock, or reduce/review the order with the customer. |
| Address confirmation missing | Confirm the actual street address against the configured branch coverage. |
| Meter or load not ready | Resolve actual load acknowledgement, metering qualification/calibration or held custody. |
| Complete refill disabled | Confirm arrival, record the full dispensed mass and upload the current visit's photo. |
| Cash/payment warning | Review the actual ledger and branch COD policy; do not invent a receipt or repeat collection. |

Software tests use disposable synthetic stock, money and photos. They do not certify physical operations. Existing production NO-GO, import/retain-all and provider/device acceptance holds remain. See the [correction matrix](../traceability/doorstep-refill-rtm.md) for evidence and release status.

## Seamless ordering continuation

See [the current end-to-end guide](seamless-ordering.md) for customer-confirmed map pins, phone-payment sharing, explicit one-step preparation/assignment and driver load/departure. It supersedes earlier routine typed pickup/arrival instructions while retaining actual supply/photo evidence and reconciliation requirements.
