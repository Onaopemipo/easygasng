> For the single-vehicle, portable-scale workflow, use [Daily weighed gas delivery](daily-delivery.md). The metered custody instructions below apply to earlier/legacy trips.

# Order to delivery: role guide

**Phone-order amendment, 25 November 2026:** every staff-created phone order, including a same-visit extra with zero additional delivery fee, requires customer profile/address confirmation and provider-verified prepayment before assignment. Self-service COD policy is separate. Use the [phone-order payment guide](phone-order-payments.md). Earlier phone-COD/immediate-extra-assignment instructions are superseded.
**Current bulk refill flow:** customer calls/orders → assign driver and tanker → dispense the requested gas at the address → photo → complete. No customer-cylinder registry or inspection. [Step-by-step guide](doorstep-gas-refills.md).

Use this guide with [driver assignment](driver-assignment.md). It includes the connected disposable-fixture Dispatch checks completed on 24 November 2026; the earlier 21 November client-demo evidence remains historical. The [acceptance matrix](../traceability/role-order-acceptance-20261121-rtm.md) distinguishes executed web checks from wider production and native acceptance. The original illustrated Word/PDF manual remains a historical edition.

## Who does what

| User | Responsibility |
| --- | --- |
| Customer / business customer | Place and pay for their own order; view delivery updates, invoice and proof; provide the private handover code for product deliveries; request a refund. |
| Sales / branch manager | Accept, prepare and confirm address coverage; arrange a safe reschedule after returned custody. |
| Dispatch / branch manager | Check readiness, assign an eligible driver, manage exceptions and review the delivery incident. |
| Inventory / finance | Inspect only when qualified; issue and independently receive stock/LPG custody; reconcile returns. The actual canonical role and assigned branch determine access. |
| Driver | Use the admin-assigned trip or start their own trip, set availability, acknowledge assignment, inspect pickup, record arrival and consented evidence, then complete the handover. |
| Finance | Issue invoices; independently verify cash and purchase-credit/refund decisions; propose invoice corrections. A different authorised reviewer approves invoice corrections. |
| Business owner | Review vehicles and operational configuration and supervise authorised delivery/cash actions. Owner access does not remove independent finance/custody checks. |
| Technician | Use the technician service workspace. It does not grant delivery assignment, customer-order proof or financial-ledger access. |

Job labels can map to the same canonical role. A second label is not necessarily an independent person. The application checks the actual account ID, role and branch. Use separate existing authorised accounts when a workflow requires independent review.

## Start a driver trip and assign the order

1. Sales prepares the order and resolves its payment, invoice, stock, safety and address-coverage requirements.
2. An owner or authorised branch manager opens **Deliveries → Assign vehicle to driver**, selects the active branch driver and available suitable vehicle, enters the actual starting odometer and verifies their own password. Confirm on-duty availability only when appropriate. The driver can alternatively use **Home → Start trip**. Admin assignment keeps GPS off.
3. Turn on **Available for dispatch**. Availability and the vehicle trip are separate requirements.
4. Dispatch opens **Assign Driver**, reads the readiness cards, refreshes after resolving blockers, selects an eligible driver and optionally adds an operational note. The server checks eligibility again on submission.

![Driver trip started with location consent off](../role-order-acceptance-20261121/evidence/driver-trip-started.jpg)

![Separate dispatch account assigned the prepared order](../role-order-acceptance-20261121/evidence/dispatcher-assigned.jpg)

If the driver already has an active trip, open **Manage trip** and use it. An owner or authorised branch manager can use **Deliveries → Manage trips → Change vehicle** after receiving and reconciling outstanding custody. Enter the old ending and replacement starting odometers separately. The change is atomic. If a vehicle is already on another trip, choose another suitable vehicle or ask dispatch to reconcile that trip. Repeated clicks do not create another trip.

## Complete a delivery

1. Driver opens the assigned order and taps **Accept order**. No acknowledgement text is required.
2. For bulk gas, qualified inventory issues the trip load and starting cumulative meter reading. The qualified driver independently checks and acknowledges the actual loaded mass and reading. Required tank/meter qualification and calibration must be current. The business does not register or inspect customer refill cylinders. An existing acknowledged tanker load can supply later orders without another load record.
3. Check the actual vehicle load against the order’s pickup manifest. For gas, this means allocated vehicle gas; it does not require registering the customer’s refill cylinder. Enter the separate **Pickup confirmation note**, then tap **Confirm gas ready** (gas) or **Confirm pickup** (products). For separately sold physical products, also check their actual quantities and allocated serials.
4. In the driver app choose **On the Way**, or use the admin **Start delivery** action after pickup is confirmed. Confirm arrival only when actually at the address.
5. For gas, record the actual new cumulative meter reading and evidence. It must account for the full authorised quantity and remain within the load and meter controls.
6. Choose a proof photo, enter a description and confirm customer consent before uploading. Use only authorised, relevant evidence. A photo is specific to the current delivery attempt.
7. For a pure gas refill, confirm actual full supply and the current photo, record actual full self-service COD cash if applicable and choose **Complete refill**. No customer code is required. For product deliveries, use the customer’s six-digit code and the existing complete-handover workflow.

![Completed gas delivery and authorised synthetic proof in driver History](../role-order-acceptance-20261121/evidence/driver-gas-delivered.jpg)

A wallet-paid delivery remains payment verified. For an eligible self-service COD order, the authorised cash handover records the amount actually received. **Collected** means cash was recorded; it is not independent verification. Finance opens **Financial Reconciliation → Cash reconciliation → Review cash receipt**, verifies identity and confirms receipt. The collector cannot independently reconcile their own collection.

![Separate finance cash verification on a phone](../role-order-acceptance-20261121/evidence/finance-cash-phone-review.jpg)

After gas deliveries, declare the remaining custody accurately. An independent authorised receiver records and reconciles the return, including a genuine zero return where applicable. Outstanding custody prevents ending the trip. Enter the ending odometer only after the trip's work is resolved, then restore availability to match actual duty status. An owner or authorised branch manager can close it through **Deliveries → Manage trips → End trip** using their own password; driver sign-in is not needed.

## Failure, return and retry

Record the real failure reason rather than claiming delivery. Stock remains in driver custody until inventory independently receives the exact returned manifest. The driver cannot receive their own return. Incomplete returns, cancellation with held stock and reassignment before return are blocked.

Once custody is returned, sales reschedules and dispatch assigns a new attempt. The new attempt does not charge the wallet or reserve the same stock again. The driver repeats acknowledgement, pickup, arrival, current-attempt proof and full customer handover. Keep the first failure and return history. Dispatch resolves the related incident after the outcome and custody are genuinely resolved.

![Returned and delivered attempts remain separate in driver History](../role-order-acceptance-20261121/evidence/driver-retry-delivered-phone.jpg)

## Customer tracking, cancellation and refunds

**My Orders → View details** has three sections: **Overview**, **Delivery updates**, and **Visit & photo history**. Times are shown in Lagos time. The public **Track Order** link opens the customer's scoped order workspace.

A permitted cancellation before pickup releases the reservation. If paid from the wallet, the automatic refund happens once. An issued invoice may still require independent review: finance proposes the appropriate void/correction and a different authorised reviewer approves it. The original issued snapshot is retained.

![Customer refund action stays above the demo notice on a phone](../role-order-acceptance-20261121/evidence/customer-partial-refund-phone-fixed.jpg)

For a delivered order, choose **Request refund → Selected quantities**, enter only the requested units, explain the reason and accept purchase credit if appropriate. Submit for review. Submission alone does not credit the wallet. Finance reviews the request separately. Approval posts one credit; rejected or replayed requests do not create extra credits. The remaining refundable quantities are enforced.

![Independent finance review action stays visible on a phone](../role-order-acceptance-20261121/evidence/finance-refund-phone-fixed.jpg)

A financial refund does not return physical stock. Use the appropriate inventory return process for actual goods. Finance also proposes a credit note matching an approved refund; a different authorised reviewer approves it. The original invoice stays immutable and its effective balance reflects the approved correction.

## Common blocked actions

| Message or situation | Resolution |
| --- | --- |
| Verify your password again before this sensitive action | Enter **Current password** in the same form and choose its verification/submit action. Vehicle and operation entries remain while you correct or repeat verification. |
| No active suitable vehicle trip / unavailable driver | Resolve the specific readiness card, use **Assign vehicle to driver** or the driver’s own eligible trip and set duty availability; refresh dispatch. |
| Already active trip / vehicle already on a trip | Review the existing trip; reconcile before ending, or choose another eligible vehicle. |
| Order changed / stale version | Refresh the order, review its current state and retry once with current information. |
| Missing acknowledgement, pickup, arrival, metered quantity or proof | Complete the missing prerequisite in sequence. Do not substitute an old-attempt photo. |
| Qualification or meter calibration expired | Obtain genuine current evidence and independent authorised verification. Do not reuse synthetic QA evidence for real work. |
| Cash/refund/credit correction needs an independent reviewer | Use a different authorised account with the required role, branch and recent identity verification. |
| Cannot cancel or reassign held custody | Independently receive the exact return before rescheduling or cancelling. |
| Invoice requires adjustment | Complete finance proposal and independent approval; do not overwrite the issued invoice or claim a zero balance prematurely. |

The 21 November demo used explicitly approved, two-hour synthetic QA qualifications and meter renewal. These are test records, not operational certification. No real delivery, funds, GPS trip, live provider transaction or device acceptance is established by this pass. Existing production NO-GO and import/retain-all controls remain unchanged.

## Connected Dispatch shift checklist

For an extra request while a driver is on the way or with the customer, open the original assigned/out-for-delivery order and choose **Extra order for this visit**. This creates a separate order for the same customer/address/driver/trip with **₦0 additional delivery**. It reserves acknowledged vehicle stock/buffer, assigns the original driver when ready and keeps separate payment, proof and confirmation. [Complete same-visit instructions](same-visit-orders.md).

| Stage | Responsible account and actual controls | Completion check |
| --- | --- | --- |
| Vehicle and duty | Owner/authorised manager: **Deliveries → Assign vehicle to driver**; select available suitable vehicle, true starting odometer and own password. | Driver Home shows the same current trip; readiness alone does not assign an order. |
| Order | Customer checkout/payment; sales prepares, operations confirms actual tanker load; finance issues/reviews the invoice; Dispatch confirms address coverage and uses **Assign Driver**. | The driver sees a current assignment and must acknowledge it. |
| LPG custody | Qualified loader: **Operations Centre → Bulk LPG loading, dispensing and returns**. Select the reserved order/trip/meter, actual loaded grams and cumulative reading. This is the finance/inventory entry point when Deliveries is unavailable to that role. | Driver independently acknowledges the actual load and meter; missing acknowledgement prevents pickup. |
| Delivery | Driver: acknowledge assignment, confirm the complete inspected pickup, start delivery, record arrival, then the authorised cumulative dispensing reading. | Gas dispensed equals the allocated quantity. Server validation rejects incorrect/stale readings. |
| Proof and handover | For pure refills upload a fresh post-dispense photo, confirm actual self-service COD if applicable and attest full supply; no code is required. Products retain the customer code. | Handover stays disabled until current-attempt proof is confirmed. A previous attempt’s photo is rejected with an explicit request for new proof. Successful delivery opens History with a confirmation. |
| COD cash | The restricted driver can record full actual self-service pure-refill COD cash at completion; independent finance verification remains separate. Product COD retains its authorised operations handover. Follow authorised operations handover/review; a different finance account verifies the recorded collection in **Financial Reconciliation → Cash reconciliation**. | Collected is distinct from verified. The collector cannot verify their own cash; invoice balance and payment are reconciled separately. |
| Physical returns | Driver Home → **Vehicle LPG → Declare measured LPG return**; independent qualified staff receive it in Operations Centre. Reconcile product manifests through the authorised manifest workspace. | Declaring a return alone does not clear custody. Exact independent receipt/recovery is required, including genuine zero remaining mass. |
| Close shift | Owner/authorised manager: **Deliveries → Manage trips**; review blockers, choose **End trip**, enter actual ending odometer and own password. | Ended trip disappears from current trips; vehicle becomes available, GPS stops and driver availability remains unchanged. Trip closure does not certify unrelated finance work. |

A synthetic example loaded 10,000 g, delivered 6,000 g and independently received the remaining 4,000 g. Another synthetic COD case delivered one product, independently verified cash and reconciled two surplus manifest units before closure. A failed wallet delivery retained custody until exact independent return, then retried with a new attempt and new proof without another wallet debit/reservation. These are isolated software acceptance examples, not evidence of real goods, money, physical measurements, travel or certification. [Connected journey matrix](../traceability/dispatch-journey-rtm.md).

## Accepting an assigned order or service job — 25 November 2026

Drivers: tap **Accept order** in the assignment popup or open the assigned order and tap **Accept order**. Technicians: open the assigned job and tap **Accept order**. No acknowledgement note or typed confirmation is required. Wait for server confirmation before continuing. If the connection fails, retry; if acceptance succeeds but refresh fails, refresh the record to see the latest status.

To refuse an assignment, choose **Decline order**, enter the reason and send it to dispatch. Reviewing or dismissing an alert does not accept it. Acceptance records the signed-in staff member and time, and does not mark an order delivered or authorise paid service work. Existing payment, stock custody, qualification, proof and completion checks still apply.

Expo Go users should reload the current preview to receive the updated controls. TestFlight installations require a future native release; this change does not build a new binary.

### “Confirm the complete pickup manifest before dispatch”

This means the latest delivery attempt has not reached `picked_up`. Assignment and acceptance do not record pickup. The admin status dropdown cannot perform the assigned driver’s physical load confirmation. The driver must verify the actual allocated vehicle load and confirm receipt where required, then select **I checked the load for this order** and **Start delivery**. Routine pickup notes are optional; custody, exact manifest and physical confirmation remain required. Gas is dispensed and photographed at the customer address later; customer refill-cylinder registration is not required. Refresh gas readiness after the actual load receipt is confirmed.

## Seamless ordering continuation

See [the current end-to-end guide](seamless-ordering.md) for customer-confirmed map pins, phone-payment sharing, explicit one-step preparation/assignment and driver load/departure. It supersedes earlier routine typed pickup/arrival instructions while retaining actual supply/photo evidence and reconciliation requirements.
