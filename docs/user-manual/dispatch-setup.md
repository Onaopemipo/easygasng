> For the single-vehicle, portable-scale workflow, use [Daily weighed gas delivery](daily-delivery.md). The metered custody instructions below apply to earlier/legacy trips.

# Set up Dispatch and assign a driver

**Phone-order amendment, 25 November 2026:** every staff-created phone order, including a same-visit extra with zero additional delivery fee, requires customer profile/address confirmation and provider-verified prepayment before assignment. Self-service COD policy is separate. Use the [phone-order payment guide](phone-order-payments.md). Earlier phone-COD/immediate-extra-assignment instructions are superseded.
For doorstep refills, the business does not register or inspect customer cylinders. Use the [corrected gas refill workflow](doorstep-gas-refills.md).

Open **Deliveries → Dispatch setup checklist**. Select the fulfilment branch. The four steps show current branch records; **Refresh setup** rechecks them after another person completes a task.

| Step | What it checks | Resolve missing items |
| --- | --- | --- |
| Branch | The selected branch exists and is active. | **Review branches** opens Operations Centre → Branches. Choose an active branch; ask the owner to review inactive or missing branch access. |
| Drivers | Registered drivers and active accounts marked available in this branch. | **Add a driver / Manage drivers & availability** opens Drivers. The owner creates or reinstates accounts; authorised staff confirm on-duty availability. |
| Vehicles | Active, LPG-suitable branch vehicles with a positive approved gas capacity. | **Register / review vehicles** opens Fleet & trips, where the owner can choose **Register vehicle**. Enter genuine approved capacities and suitability evidence; confirm the current password when requested. Managers can review trips but cannot register vehicles. |
| Operational readiness | An available driver on an active suitable branch trip, configured delivery windows/capacity/coverage, delivery ordering and operational assignment controls. | Choose **Assign vehicle to driver** in Dispatch, select the driver and an available branch vehicle, and enter the starting odometer. Confirm the on-duty checkbox only when appropriate and verify your own password. The driver can also use **Home → Start trip**. **Review delivery settings & coverage** opens the selected branch’s **Delivery & Dispatch** settings. Changes keep their existing proposal/approval controls. Owner-only release review does not enable dispatch automatically. |

Setup is checked per branch. Owners with several branches choose one; managers see only their authorised branch. An owner or branch manager can now start the vehicle trip directly from Dispatch without signing in as the driver. A driver being available does not mean they have started a trip. A vehicle’s registered capacity is not a substitute for actual metered quantity or custody evidence. Four ready setup steps do not certify that every order can be fulfilled.

From **Orders** or the **Dispatch Queue**, open assignment. Eligible drivers appear first. **Blocked drivers (count)** starts collapsed; expand it to see each driver’s exact blocker, responsible person and next step. Blocked and unchecked drivers cannot be selected. Resolve the task, then choose **Refresh eligibility**. If no driver is ready, the explanation and expandable blockers remain visible.

Select a ready driver, optionally add an operational note and confirm through the existing guarded workflow. The server rechecks current role/branch, driver availability, trip/vehicle, capacity, payment, stock and custody. A previously displayed ready option cannot bypass a new blocker. Read errors or changed branches clear the old setup result; refresh after reconnecting.

Assignment now separates **Order preparation** from **Driver readiness**. Shared payment/coverage blockers appear once, with direct order actions. A driver with active orders can take another eligible order. For a customer requesting extra goods on the same active visit, use **Extra order for this visit** on the original order; the separate extra order has no additional delivery fee. Follow the [same-visit guide](same-visit-orders.md) for acknowledged vehicle stock, payment and reconciliation requirements.

No setup button changes business records automatically. This web change creates no mobile binary and does not change existing production release decisions. See [verification](../dispatch-setup/README.md) and [traceability](../traceability/dispatch-setup-rtm.md).

The checklist is live on the existing client demo. At verification, Lagos had three setup steps ready; the missing step was an available driver on an active suitable-vehicle trip. The existing order also retained its own address controls. These records were left unchanged.

## Assign a vehicle directly as an administrator

1. Open **Deliveries → Assign vehicle to driver** (also available in Operational readiness or the missing-trip warning).
2. Choose the branch if required, then the **Driver** and **Vehicle**. Only active drivers without an active trip and available LPG-suitable vehicles with approved capacity are offered.
3. Enter the actual **Starting odometer (km)**.
4. Leave **I confirm the driver is on duty — mark available for deliveries** checked only when the driver is on duty. Uncheck it to keep availability unchanged. This option is absent if your staff-management authority is revoked.
5. Enter your **Current password** and choose **Verify and assign vehicle**. The trip starts and Dispatch refreshes automatically; the driver sees it on Home. You can then assign an order normally.

Owners and branch managers can use this action within their authorised scope. GPS sharing stays off; an admin cannot give location consent for a driver. No driver sign-in or permanent vehicle/account change is required. A driver or vehicle already on a trip is listed separately: choose **Manage trip** to reconcile and end it or change vehicles directly. The existing payment, coverage, stock and custody checks still apply to each order.

On an incorrect password or failed save, entries stay in the form. Retry an uncertain save with the same entries so it cannot create a duplicate trip. **Refresh options** rechecks availability; edited entries require confirmation before being discarded. Closing a pending save is blocked. [Verification matrix](../traceability/dispatch-vehicle-rtm.md).

## End a trip or change its vehicle as an administrator

1. Open **Deliveries → Manage trips**. Select the branch and **Driver / current vehicle**. Alternatively, expand **Drivers already on a trip** in the assignment dialog and choose **Manage trip** beside the driver.
2. Review the current vehicle, starting odometer and reconciliation check. If blocked, use **Review product manifests**, **Review LPG custody** or **Review deliveries & returns**. Authorised operations/finance staff must complete the existing receipt, return and reconciliation workflows; refresh the trip afterwards.
3. Choose **End trip** to record the actual current vehicle ending odometer. Choose **Change vehicle** to also select a different available suitable branch vehicle and enter that replacement vehicle’s actual starting odometer. These are separate readings and may be different.
4. Enter **your own current password**, then choose **Verify and end trip** or **Verify and change vehicle**. Dispatch refreshes automatically. No driver sign-in is required.

Owners and authorised branch managers can use these controls. Ending is blocked by unreconciled product manifests, bulk LPG custody, assigned/in-transit deliveries and held delivery goods/cylinders. A stale trip, unavailable replacement or failed reconciliation cannot force a change. Changing a vehicle closes the old trip and starts the replacement together: if either part fails, the old trip remains intact. Nothing transfers or clears custody automatically.

Driver availability stays unchanged. Location sharing stops on the ended trip and stays off on a replacement trip; an admin cannot provide the driver’s GPS consent. Incorrect passwords clear only the password; entries remain for retry. Edited entries require confirmation before refresh, mode changes or dismissal; pending saves cannot be dismissed. [Trip management verification matrix](../traceability/dispatch-trip-rtm.md).

The trip controls are published on the [client demo](https://easygas-client-demo.vercel.app/admin/deliveries). At verification, it had no active trips; start a duty trip using **Assign vehicle to driver** before managing one. Existing hosted records were preserved. Positive end/change and reconciliation cases were tested on disposable synthetic fixtures.

For the connected shift, follow the [assignment-to-delivery, cash/physical reconciliation and trip-end checklist](order-to-delivery.md#connected-dispatch-shift-checklist). Earlier-attempt proof is rejected, and current-visit proof must be confirmed before handover. Confirmed deliveries open the driver’s History.

## Selecting a ready driver before order preparation is complete

Click anywhere on a ready driver row, or focus its radio button and press Space. A larger green radio, outlined card and **Selected** badge show the current choice. This is a draft selection; it does not assign, reserve or dispatch anything. You can select a ready driver while **Order preparation** still lists a requirement.

For an address-coverage warning, use **Confirm address coverage**, check the actual street address against the approved branch coverage and save the genuine confirmation. Return to assignment, refresh eligibility and choose the driver again if the form was reopened. Complete all current payment/stock/vehicle requirements before **Assign driver** becomes available. The operational note is optional. Changing the driver does not clear an order blocker. Blocked drivers and release-disabled assignment remain unavailable.

## Accepted order waiting for vehicle gas readiness

**Accept order** confirms the assignment. It does not record gas being loaded onto the vehicle. If the driver sees **Vehicle gas readiness**, use **Open vehicle gas load** to see the missing load or confirm its receipt. No customer cylinder registration is required for a tanker refill.

To resolve a missing load without leaving the order:

1. Open **Orders → Details** for the assigned gas order. In **Vehicle gas readiness**, choose **Renew meter calibration**. The same actions also appear inside **Start delivery** and **More order actions**.
2. Review the displayed assigned driver, vehicle and meter. Enter the genuine renewed certificate reference, expiry (your local time) and evidence. Choose **Renew meter calibration**. Existing active meter custody must reconcile first; owner verification and the independent metering qualification remain required.
3. The same modal advances to **Issue LPG load**. Order, vehicle/trip and the sole current meter are already selected. Enter the actual loaded mass, cumulative meter reading and loading evidence. Choose **Issue measured LPG load**. Staff must hold the existing loading qualification; order gas, capacity, branch stock and current calibration are rechecked. Multiple current meters require an explicit choice.
4. The modal stays open and shows the saved allocation. The driver independently checks the actual loaded mass/starting reading and confirms receipt in **Work → Trip & custody → LPG**. Use **Refresh gas readiness** in the order after that confirmation. The driver then checks the allocated load and starts delivery; an admin load issue does not supply driver acceptance or pickup.

Pending saves block Back, refresh and dismissal. Failed saves retain their draft and logical operation for retry. If the driver, trip or order changes, refresh the order before using its new context. The server rejects stale context. Calibration/loading fields never contain invented measurements or a future certificate expiry.

**Fleet alternative:** the same existing controls remain at **Dispatch → Fleet & stock → LPG custody → Bulk LPG loading, dispensing and returns**. Meter renewal is owner-only; load issue is available to authorised qualified owner/finance staff. Driver acknowledgement remains independent.

For the reported demo order **EG-2026-75ADFA5D**, read-only checks on25 November2026 showed acceptance already recorded, payment verified and an active vehicle trip, but no gas load on that trip. Its meter calibration expired on21 November2026. The order needs12.5 kg (12,500 g) allocated; the actual total vehicle load and starting meter reading must be measured and entered by the business. The user chose to enter actual details, so these hosted records were left unchanged. Old reconciled loads on other trips cannot be reused as current custody.

When a real active load already exists, reuse the existing approved allocation/extra-order workflow against available acknowledged stock. Do not create a second fictional load or return to the depot merely to accept an extra order. Every phone order still requires verified payment; same-visit extras retain zero additional delivery fee.

A failed or timed-out readiness read keeps **Start delivery** unavailable and offers **Refresh gas readiness**. Refresh after reconnecting. This guidance is in the current Expo Go source preview; TestFlight0.1.0(5) has not been rebuilt in this repair. [Diagnosis, verification and remaining work](../driver-load-readiness/README.md).

## If the LPG entry forms are missing

Check the role beside your profile. **Service Manager** can view LPG custody but cannot renew meter calibration or issue loads. Ask a qualified **Business Owner** to use their own account; independently qualified **Finance** staff can issue loads after calibration is current. The page now explains this permission limit instead of silently hiding the fields. No extra access is granted by opening a trip or an order.

**Trip details** shows journey information. On an active trip, **Record LPG details for this trip** lists the driver’s gas orders awaiting allocation. Open the relevant order directly, then use **Vehicle gas readiness**. A Service Manager sees **Open order** and the permission explanation; authorised staff see the renewal/loading actions in that order. The **LPG custody** tab also shows the role explanation above its records. Renew calibration and enter actual measurements using an authorised account; history rows are not entry forms.

## Compact Branch setup —3December2026 local continuation

Open **Deliveries → Branch setup**. Choose **Setup branch**, use the refresh icon to recheck, and read the single readiness summary. The four rows link to branch, driver, vehicle/trip and operational reviews. When operational checks are missing, expand **View missing requirements**; release holds remain visible and cannot be enabled here.

**Assign vehicle to driver** appears once at the top and opens the existing verified assignment dialog. **Manage trips** sits in the Operational readiness row and opens the existing reconciliation-aware trip dialog. Merely viewing setup or opening a dialog does not assign orders, start/end trips or clear custody.

Vehicle registration/edit/delete/restore permissions are governed by current Admin or explicit **Manage vehicles** grants and branch scope; earlier owner-only wording must not override the later vehicle-management policy. See [vehicle management](vehicle-management.md). The new layout has local desktop/phone/dark acceptance; it has not yet been rolled out to the hosted demo.
