# Assigning a delivery driver

This guide supplements the historical Word/PDF manual. Use the **Orders** order-details action or **Deliveries → Assign Driver**; both show the same current server checks. Release verification is tracked in the [assignment matrix](../traceability/driver-assignment-rtm.md).

## Assign from Orders

1. Open the order, select its status action and choose **Assign driver** after preparation.
2. Read **Driver readiness**. Confirm the displayed fulfilment branch. Drivers in other branches are excluded.
3. For each blocked driver, read the exact requirement, the responsible person and the resolution steps. A blocked driver cannot be selected.
4. Resolve the issue through its normal workflow. Select **Refresh eligibility** when finished. Refresh clears the previous selection while preserving your operational note.
5. Choose an eligible driver, optionally add an operational note and submit. The server rechecks current payment, safety, stock/custody, driver, vehicle and order-version requirements.

## Assign or reassign from Deliveries

Open **Assign Driver** (or the reassignment action), review the same readiness cards, select an eligible driver and submit. Notes are optional for initial assignment; reassignment requires the actual reason. Refresh after resolving a blocker. If a requirement changes before submission, the drawer keeps the reason and displays the rejection; refresh and select again. A prior green check is a snapshot, not a guarantee or authorisation to skip final checks.

## What each blocker means

The verified client-demo screens below show a driver with **two** independent requirements: availability is off and no vehicle trip is active. Resolve both, then refresh. A duty trip is separate from the driver’s availability switch.

![Orders shows the exact missing requirements and resolution steps](../driver-assignment/evidence/orders-desktop-light.jpg)

![Dispatch Centre uses the same driver readiness cards](../driver-assignment/evidence/dispatch-desktop-light.jpg)

On a phone, scroll within the assignment panel. The confirmation stays disabled until an eligible driver is selected and current order requirements are satisfied; the demo notice clears the action.

![Phone assignment action remains blocked with the reason preserved](../driver-assignment/evidence/dispatch-phone-action.jpg)

| Requirement | Who resolves it | Next step |
| --- | --- | --- |
| Driver has no active vehicle trip | Dispatch / driver | Use **Assign vehicle to driver** to select a suitable available branch vehicle and enter the starting odometer, then verify the admin password. Alternatively the driver uses **Home → Start trip**. Admin-created trips keep location sharing off. Then refresh eligibility. |
| Driver account is inactive | Business owner | Review the actual account in **Drivers** or use another active driver. |
| Driver availability is off | Authorised staff / dispatch | Confirm the driver is on duty and update availability in **Drivers**, or choose someone else. Availability does not start a trip. |
| Active trip belongs to a different branch | Driver / dispatch | Use a trip in the fulfilment branch. Reconcile existing custody before ending the old trip and starting another. |
| Trip vehicle is inactive | Business owner / driver | Review the vehicle or use another approved vehicle after the original trip is reconciled. |
| Vehicle is not verified for LPG transport | Business owner / driver | Review genuine suitability evidence and use a verified vehicle. Starting a trip does not establish suitability. |
| Trip vehicle belongs to a different branch | Business owner / dispatch | Review the vehicle’s branch and use an appropriate branch vehicle without transferring unresolved custody. |
| Vehicle gas capacity exceeded | Dispatch / operations | Compare the displayed required and approved kg. Demand includes this order, other assigned deliveries and extra physical LPG custody. Use another eligible vehicle or reconcile existing work/custody. Do not raise the approved limit just to clear the error. |
| This driver is already assigned | Dispatch | Keep the assignment or choose a different eligible driver for reassignment. |
| Payment, invoice, inspection or custody review | Responsible finance / qualified operations staff | Follow the specific canonical rejection. Resolve the stated review through the existing workflow, then refresh. Resolving one blocker can reveal the next order-level requirement. |

## Review vehicles as the owner

Use **Review branch vehicles and trips** on a blocked driver’s card. This opens **Deliveries → Manifests, LPG, trips & returns → Driver trips, vehicle and fuel records**. Review the branch, vehicle status, genuine LPG suitability and approved capacity. Only the business owner has the existing **Register vehicle** action. Do not create duplicate accounts or fabricated safety evidence. The owner or branch manager can now use **Deliveries → Assign vehicle to driver** to start the trip directly after password confirmation; the driver can also start their own trip. Order assignment remains a separate action.

A duty trip can cover multiple orders. Complete delivery custody and vehicle/stock/LPG reconciliation before ending it. If the list is empty, ask the business owner to review driver accounts and branch assignments. If eligibility cannot load, refresh before assigning; a failed read does not make a driver eligible.

## Continue through handover and reconciliation

The [current order-to-delivery guide](order-to-delivery.md) explains the actual driver trip, separate dispatch assignment, acknowledged manifest/LPG custody, delivery proof, handover, independent cash review and failed-delivery return/retry. If a duplicate trip is attempted, open **Manage trip** to review the current trip. A vehicle already on another trip must be reconciled or replaced by another eligible vehicle. These conflicts now give an actionable message while preserving the existing trip.

## Verify your password when registering a vehicle

Open **Deliveries → Manifests, LPG, trips & returns → Driver trips, vehicle and fuel records** as the business owner. Fill the vehicle details, enter your existing login password in **Current password**, then choose **Verify and register vehicle**. Verification and registration run through that one action.

![Current password and the verification action](../fleet-verification/evidence/phone-current-password.jpg)

If the password is incorrect, the form displays the error and clears only the password field. Your branch, registration label, capacities and other vehicle entries stay in place. Enter the correct password and submit again. After a successful save, the password input is removed and the form confirms it was saved.

Other shared operation forms display the same inline field if their server verification has expired. Complete verification in the original form; you do not need a separate page or to re-enter the operation details. The server still checks your role, branch and five-minute verification window. The show-password control only changes visibility and does not submit the form.

The fix was verified with one labelled synthetic QA vehicle, with LPG suitability left off. Only the labelled QA vehicle was created; existing orders, stock, ledger records, vehicles and trips were preserved. See the [verification matrix](../traceability/fleet-verification-rtm.md).

Current Dispatch setup: use the [single branch checklist](dispatch-setup.md) before assignment. Ready drivers appear first; expand **Blocked drivers** for exact requirements and next steps. Existing password, approval and final safety/custody checks remain.

## Change or end a driver’s current trip

An owner or authorised branch manager can use **Deliveries → Manage trips** without signing in as the driver. Select the current trip, resolve the displayed custody/delivery blockers, then end it or change its vehicle with actual odometer readings and your own password. Changing vehicles is one atomic action; failed replacement leaves the original trip intact. This does not reassign orders, transfer stock, change availability or grant GPS consent. [Step-by-step trip controls](dispatch-setup.md#end-a-trip-or-change-its-vehicle-as-an-administrator).

## Selecting a ready driver before order preparation is complete

Click anywhere on a ready driver row, or focus its radio button and press Space. A larger green radio, outlined card and **Selected** badge show the current choice. This is a draft selection; it does not assign, reserve or dispatch anything. You can select a ready driver while **Order preparation** still lists a requirement.

For an address-coverage warning, use **Confirm address coverage**, check the actual street address against the approved branch coverage and save the genuine confirmation. Return to assignment, refresh eligibility and choose the driver again if the form was reopened. Complete all current payment/stock/vehicle requirements before **Assign driver** becomes available. The operational note is optional. Changing the driver does not clear an order blocker. Blocked drivers and release-disabled assignment remain unavailable.

## Accepting an assigned order or service job — 25 November 2026

Drivers: tap **Accept order** in the assignment popup or open the assigned order and tap **Accept order**. Technicians: open the assigned job and tap **Accept order**. No acknowledgement note or typed confirmation is required. Wait for server confirmation before continuing. If the connection fails, retry; if acceptance succeeds but refresh fails, refresh the record to see the latest status.

To refuse an assignment, choose **Decline order**, enter the reason and send it to dispatch. Reviewing or dismissing an alert does not accept it. Acceptance records the signed-in staff member and time, and does not mark an order delivered or authorise paid service work. Existing payment, stock custody, qualification, proof and completion checks still apply.

Expo Go users should reload the current preview to receive the updated controls. TestFlight installations require a future native release; this change does not build a new binary.

### Pickup confirmation after acceptance

**Accept order** is note-free. Pickup is a separate action: check the actual vehicle load, enter **Pickup confirmation note**, then select **Confirm gas ready** (gas) or **Confirm pickup** (products) and **On the Way**. Admin **Start delivery** is allowed only after this pickup record exists. For a gas refill, confirm allocated vehicle gas rather than registering the customer’s cylinder. The earlier acceptance-note removal accidentally hid this separate pickup input; the current Expo Go source restores it. Reload the preview to receive the repair.

### Readable driver load summary

The driver now sees **Load for this delivery** with the gas quantity (for example **6 kg gas**) and any separately sold products and their allocated serials. Internal database IDs, JSON field names and refill capacity metadata are not shown. Check the actual load, enter the pickup note, then tap **Confirm gas ready** for a refill or **Confirm pickup** for physical products. If load details are unavailable, refresh or contact dispatch. A missing directions button remains a separate destination-confirmation issue for dispatch; this presentation change does not confirm a map pin. Reload Expo Go to receive the updated screen.

## Seamless ordering continuation

See [the current end-to-end guide](seamless-ordering.md) for customer-confirmed map pins, phone-payment sharing, explicit one-step preparation/assignment and driver load/departure. It supersedes earlier routine typed pickup/arrival instructions while retaining actual supply/photo evidence and reconciliation requirements.
