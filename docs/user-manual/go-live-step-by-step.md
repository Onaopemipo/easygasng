# EasyGas: configure the business in the right order

26 November 2026 · Owner/Admin operating guide · Start with one branch, one vehicle and one delivery team.

This is a setup sequence for the current doorstep-refill business model. It does not certify commercial readiness or change settings. The current client website is a synthetic demo; its payment code accepts Paystack test credentials and synthetic data only. Live phone-order payment collection needs a supported live integration and separate acceptance before trading. Existing production NO-GO, historical-import hold, retain-all and physical/provider/device gates remain. Do not copy demo people, bank accounts, stock or calibration evidence into the business environment.

## First understand the three kinds of work

| Kind | Examples | When to do it |
| --- | --- | --- |
| Business configuration | Prices, delivery areas, opening hours, payment policy | Initially, then when the business changes |
| People and equipment | Staff access, vehicle capacity, meter certificate, qualifications | Initially, then on expiry, replacement or personnel changes |
| Daily operations | Start trip, actual gas load, driver receipt, orders, returns and reconciliation | Each real trip/load/order as applicable |

A calibration reference identifies the vehicle meter's actual certificate or report. Record it when registering the meter and renew it when due. It is not required afresh for every order. A load is a physical quantity on a particular trip; later orders can reuse its genuinely available acknowledged stock. Assigning another order does not mean the vehicle was loaded again.

## 1. Have the technical operator prepare the real environment

**Who:** technical operator, with Owner and finance sign-off. **Where:** hosting/provider administration, outside Business settings.

Ask the operator to demonstrate, rather than just report that flags are enabled:

- The correct business domain, HTTPS backend, production database, current required migrations, protected secrets and least-privilege access. Keep demo and real data separate.
- Supported live payment processing: the present test-only integration must first be extended and accepted for real merchant use. Changing Settlement bank details or Legacy payment integration cannot enable it.
- Secure invitation/payment-link storage; approved transactional email sender and supervised message worker; approved WhatsApp channel/templates and transactional permission if using WhatsApp. Queued is different from delivered.
- Private proof-photo storage, upload/retrieval, actual camera permission and successful delivery proof on the supported installed driver app.
- Correct public/payment/app-link origins; current mobile build connected to the intended backend. New web changes do not update an installed TestFlight app automatically.
- Monitoring, job heartbeats, backup and a demonstrated restore, support contact and responsibility for outages.
- Reviewed field-operation/LPG release controls, not a blanket enabling of every experimental feature.

**Move on when:** the intended environment is identified and technical blockers have named owners. Configure and practise in staging while real payment/release gates remain unresolved. Keep public ordering in the business environment closed until final sign-off.

## 2. Sign in as the Business Owner and select the branch

**Where:** **Admin → Settings → Settings branch**; **Operations Centre → Branches**.

Use the Owner/Admin account for initial setup. The Service Manager account shown in earlier screenshots can dispatch within its branch but cannot renew calibration or issue LPG loads. Individual privileges can restrict a role further. Never use another person's password.

Review the actual branch, name and active status in Operations Centre. Start with one operational branch. Confirm Settings, stock, staff and vehicles all refer to it.

**Move on when:** the Owner can see the intended branch and business settings, with no dependency on the labelled sandbox branch/location.

## 3. Learn the setting-save sequence once

For every setting below:

1. Search its exact title in **Business settings**, or select the category.
2. Open **Update / Propose Change / Edit Setting**, as offered. Check branch and active version.
3. Enter the approved values using the printed units. Add a useful reason for the configuration change.
4. Choose **Review change**; inspect before/after values and choose the final submission action.
5. Verify your own password if requested.
6. In **Approval Centre**, obtain the actual independent decisions shown. Check that the request becomes **Active** and the setting's current value/version changes.

Draft, pending approval and scheduled are not active. Owner automatic approval applies only where the current server explicitly permits it. Payment, access and qualified safety decisions retain their independent checks. Routine order operational notes are optional; this does not make protected setting-change reasons or physical evidence optional.

**Move on when:** you have verified an approved setting actually changes its downstream display. Do not turn on automatic approval just to remove a blocker.

## 4. Create the real people and approval coverage

**Where:** **Staff Management**, **Drivers**, and **Technicians** where relevant; access changes in **Settings → Staff & Security**.

| Person | Work they should perform |
| --- | --- |
| Owner/Admin | Initial business configuration, staff oversight, vehicle/meter registration and qualified calibration renewal |
| Service Manager / dispatcher | Phone orders, address review, driver assignment and authorised trip management |
| Finance/inventory staff | Genuine stock receipts, payment review and independent reconciliation; LPG load issue only with existing authority and current qualification |
| Driver | Own trip/deliveries, actual load receipt, travel, metering and photo completion |
| Qualified reviewers/receivers | Independent qualification/safety and physical custody reviews within their actual authority |
| Technician, if selling services | Assigned work within genuinely verified qualifications |

Invite each person using their real deliverable email, correct branch and role. The current invitation process requires acceptance, replacement of the temporary password and two independent access approvals. Provide the necessary genuinely separate reviewers; creating multiple accounts for one person does not create independence.

Verify current, independently evidenced loading/metering/safety qualifications through the applicable qualification controls. An access role is not a qualification. A typed qualification code is not proof of training or authorisation. Confirm expiry dates and the people responsible for renewals.

**Move on when:** every required person can sign in to their own workspace, reviewers can perform their assigned approvals, and the driver can see Deliveries. Resolve invitations that are queued but never received before relying on staff access.

## 5. Enter business identity and customer information

**Where:** **Settings → Business & Website**, then **Policies & Terms**.

Configure **Invoice & receipt business details** using verified legal name, address, phone and document evidence; add other identifiers only if actually applicable and available. Configure **Homepage & public contact details** and **Branch opening hours**. Document identity and public contact copy are separate.

Review the delivery, refund, cancellation, privacy, general terms and any wallet/service policies used at launch. Publish the approved text with the correct effective date. Check what a customer actually sees. Policy text does not itself configure fees, wallet access or refunds.

**Move on when:** public contacts/hours and a newly generated training invoice show the correct information; the required policies are effective and visible.

## 6. Set the gas offer, quantities and delivery charges

**Where:** **Settings → Gas & Products** and **Delivery & Dispatch**.

| Setting | What you decide |
| --- | --- |
| Gas selling price per kg | Your approved selling price, entered in naira/kg |
| Gas order quantities & cylinder sizes | Minimum and maximum purchase, quantity increment, decimal precision and supported capacity choices |
| Flat customer delivery fee | Approved normal delivery charge, entered in naira; zero means deliberate free delivery |
| Bookable delivery windows | Actual staffed slots, using distinct 24-hour ranges |
| Order capacity per delivery window | A realistic whole-number order limit for each date/slot |
| Delivery coverage locations | Genuine serviceable boundaries, correct branch and active/visible status |

Use the Settings search for each title. Do not copy example prices or limits as business decisions. Branch opening hours are customer information; delivery windows determine bookable times. Route-cost estimates are internal estimates and do not set the customer's delivery fee.

For coverage, choose staff confirmation of each actual address unless the Owner genuinely approves servicing the whole named area. A location called Lekki or Lagos Island alone does not establish street-level coverage. Customers must supply the real address and confirm the destination pin for directions; staff review actual coverage where required. Do not guess a map pin to clear a warning.

The normal customer cylinder stays at the customer's premises. **Do not create or inspect a customer-cylinder record for doorstep refills.** Separately sold empty-cylinder products have their own company-stock controls.

**Move on when:** a fresh training quote shows the intended kilograms, per-kg price, delivery charge, branch and available slot; unsupported quantities/addresses are rejected.

## 7. Record actual opening stock

**Where:** **Inventory** and the authorised bulk-gas receiving workflow. **Stock & Valuation** configures valuation, not physical quantities.

Record genuinely received LPG with its actual quantity, supplier evidence and acquisition costs. Receive any accessories/empty cylinders you actually intend to sell. Approved selling prices and storefront visibility add no stock. Keep depot stock distinct from the custody of gas already on a vehicle, without counting it twice.

Use complete actual receipt costs before relying on weighted-average valuation. Leave the report honestly unavailable if cost evidence is incomplete; selling price is not acquisition cost. Historical imports remain on hold until separately authorised and reconciled.

**Move on when:** the branch's physical stock agrees with the supported records, and finance can explain the quantity and cost basis.

## 8. Register the vehicle and its real meter

**Where:** **Deliveries → Fleet & stock → Fleet & trips → Register vehicle**, as Owner.

Record the real vehicle, branch, approved gas capacity, active/LPG-suitable status and genuine product payload capacity if carrying goods. Enter fuel-use data only where actually available and needed for estimates. Confirm your own password.

Under **Fleet & stock → LPG custody**, use **Register calibrated mass meter** for a new meter. Supply its actual vehicle, serial, certificate/report reference and expiry. The existing registration form may request the vehicle's record ID; obtain it from that vehicle's record reference, not from the number plate or an unrelated trip.

For an existing expired meter on an assigned order, **Orders → Details → Vehicle gas readiness → Renew meter calibration** opens the simpler preselected form. Record the real renewed reference, expiry and evidence. It advances to loading without leaving the order. Existing unreconciled meter custody must be resolved before replacing its certificate.

**Move on when:** the correct vehicle and meter are registered, required current qualifications are verified and calibration is current. The settings do not perform the physical calibration; obtain the actual evidence from the equipment's qualified service/calibration provider.

## 9. Prepare the payment route

**Who:** Owner, finance, independent reviewers and technical operator. **Where:** **Settings → Payments & Wallet** and the **Wallet & Payments** operational workspace.

Your approved phone-order rule is **pay first for every phone order**, including extra orders during an existing visit. A live, accepted payment-link integration is therefore a launch dependency. The present Paystack editor/runtime is sandbox only. Do not use test checkout, fake receipts or a setting switch to represent real prepayment.

Configure only the payment capabilities actually supported and approved:

- **Online payments & fees:** approved channels, fee bearer/rules, limits and quote timing. Keys belong in protected server configuration, never a setting's reference field. Live processing needs the separate implementation/acceptance mentioned in step 1.
- **Settlement bank details:** verified governed business account metadata. This does not configure customer transfer instructions or a payment gateway.
- **Wallet access / Cash & bank-transfer wallet limit:** only if launching the wallet and its independent funding verification. Customer transfer instructions need separate, verified branch configuration by the technical operator.
- **Cash on delivery:** only if intentionally offering it for eligible self-service orders with actual collection and independent cash verification. It does not allow unpaid phone orders.

**Move on when:** the intended live route has been implemented, accepted and independently reconciled. In training, test success, pending, duplicate and failed payments in the isolated sandbox. A success redirect, customer screenshot or sent link is not server-verified payment.

## 10. Enable only the other features being launched

| Category | Launch decision |
| --- | --- |
| Products | Approve price, receive real stock, then enable visibility for the specific items being sold |
| Services & Safety | Leave unavailable if not launching services. Otherwise approve the service checklist with qualified independent review, configure offering/areas/pricing/call-out/inclusions, verify technicians and test booking through settlement before opening it |
| Rewards & Retention | Defer unless programme economics, budgets, consent, sending/issuance controls and acceptance are ready |
| Customer reviews | Optional; obtain publication/photo consent, moderate and use the separate Publish action |
| Recurring orders | Optional; needs explicit customer consent, price ceiling and supervised scheduling; no automatic card/wallet debit is implied |
| Dispatch route & cost estimates | Optional; trusted route processing and genuine pins/GPS/fuel data are separate from basic delivery setup |
| Legacy controls / approval safeguards | Leave them alone unless there is a reviewed compatibility need; the legacy payment switch cannot enable live checkout |

**Move on when:** customers can see only the capabilities your team can fulfil. Keeping optional features off reduces launch complexity.

## 11. Rehearse one complete order before opening the business channel

Use isolated training accounts and stock first. Do not treat that as proof of real provider or physical acceptance.

1. **Start the duty trip:** Dispatch chooses **Assign vehicle to driver**, selects the on-duty driver and available suitable branch vehicle, records its actual starting odometer and verifies their own password. No driver sign-in is required for the admin action. GPS consent remains the driver's choice.
2. **Create the phone order:** staff selects/creates the customer, requested kilograms, address/pin and delivery slot; reviews the quote and creates the pending order. Send its private payment/profile link by an actually working authorised email/WhatsApp route.
3. **Customer confirms and pays:** a first-time customer completes basic profile/address; verified payment confirms the order. Wait for the actual paid/accepted state.
4. **Prepare/assign:** confirm actual coverage where needed, select an eligible driver and save. Ready drivers appear first; expand blockers for exact missing items. The modal stays open and shows the next action. A driver can hold multiple eligible orders within real capacity/custody limits.
5. **Issue/confirm the actual load if missing:** qualified Owner/finance uses the order's **Issue LPG load** with actual loaded mass, cumulative starting reading and evidence. The driver independently confirms actual receipt in **Trip & custody → LPG**. Reuse a genuine acknowledged load for later allocations; do not invent another load per order.
6. **Driver accepts and travels:** tap **Accept order**, check the allocated vehicle load and choose **Start delivery**. Use the confirmed destination for directions and record arrival.
7. **Refill and record:** supply the purchased quantity and record the actual new cumulative meter reading. Obtain photo consent, take a fresh photo, upload/synchronise it and wait for server verification. Confirm full handover and **Complete Refill**. Pure gas refills require no customer code; product/mixed handovers retain their applicable code checks.
8. **Check completion:** the customer and business see Delivered, payment/stock agree, and the next order can continue without closing the duty trip.
9. **Reconcile the trip:** finish all assigned orders, declare actual remaining gas/goods, obtain independent measured receipt/reconciliation, resolve cash where applicable and investigate discrepancies. Use **Deliveries → Manage trips → End trip** with the true closing odometer. A declared return alone does not clear custody.

For a paid extra order while the driver is on the way or with the same customer, use **Extra order for this visit** on the original active order. It retains the destination/driver/visit and **₦0 additional delivery**, but needs its own verified prepayment, dispensing and photo record. A different/new visit is a normal delivery.

**Move on when:** every role can complete its part and recognise a failed/pending step. Required real-provider, physical-equipment, installed-device, backup and release acceptance remain separate; never turn a failed check into an invented record.

## 12. Open ordering only after the launch decision

**Where:** **Settings → Delivery & Dispatch → Accept delivery orders**, following the actual approvals/activation rules.

Confirm technical/provider acceptance, real people/stock/equipment, required policies and the agreed release scope. Review **Launch Readiness** and its unresolved evidence; a green Dispatch setup checklist covers branch prerequisites, not all commercial readiness. The existing production NO-GO is not cleared by this guide.

When the authorised launch decision is recorded, activate only the approved branch/capabilities. Check one fresh customer quote and the monitoring/support arrangements. No production change has been made by preparing this guide.

## Daily routine after setup

**Open:** verify actual stock, on-duty staff, active suitable vehicles, current qualifications/calibration, delivery windows/capacity, incidents and provider/worker health; start the actual trip and record/acknowledge physical loading as required.

**Each order:** confirm customer/address/payment, prepare/assign, accept, depart, arrive, meter, obtain consented fresh photo and complete. Routine operational notes can be blank; exception reasons and required evidence remain mandatory.

**Close:** complete or properly resolve deliveries, independently reconcile gas/goods/cash, investigate discrepancies, end the trip and update actual duty availability. Keep unresolved items visible.

## Commonly confused terms

| Term | Plain meaning |
| --- | --- |
| Active setting | Approved value actually applied; different from a draft/pending/scheduled request |
| Available driver | On duty for assignments; does not establish an active vehicle trip |
| Vehicle capacity | Approved carrying limit; does not establish how much gas is actually loaded |
| Calibration reference | Actual vehicle-meter certificate/report number; renewed when due |
| Meter reading | Cumulative mass shown by the equipment, using the field's printed unit |
| LPG load | Genuine measured gas issued to a specific vehicle trip, separately acknowledged by the driver |
| Delivered | This customer order is fulfilled; the trip can continue |
| Reconciled | Independent records agree on gas/goods/cash, with required discrepancies resolved |
| Settlement bank account | Governed business account metadata; separate from gateway credentials and customer wallet transfer instructions |
| Service Manager | Branch operations role; view-only LPG calibration/loading under current permissions |

**Units:** selling prices/money editors normally show naira; some advanced routing/rewards fields explicitly use kobo (100 kobo = ₦1). Operational LPG fields may use grams (1,000 g = 1 kg). Follow the printed unit, not a copied example. Business delivery schedules use Lagos time; calibration expiry currently labels the input as your local time.

## Further detail and source of truth

- [Complete field-by-field Owner manual](owner-settings-complete.md) for all nine categories and retained setting keys.
- [Dispatch setup and permission guidance](dispatch-setup.md), [current ordering/driver sequence](seamless-ordering.md), [phone-order payment links](phone-order-payments.md).
- [Payment runtime](../../apps/web/lib/payments/runtime.ts), [settings taxonomy](../../packages/business-rules/src/admin-settings-purpose.ts), [LPG permissions](../../apps/web/components/lpg-setup-access.tsx), [canonical LPG controls](../../apps/web/lib/bulk-lpg.ts).

Source review and guide preparation do not certify current hosted values. Historical PDF/Word manuals have not been regenerated; use this current operating sequence with the linked focused updates.
