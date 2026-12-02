# Phone orders: profile, payment and Dispatch

Current approved workflow, 25 November 2026. **Every phone order is prepaid**, including an extra order requested while the driver is on the way or already at the customer. A same-visit extra has **no additional delivery fee**. This explicitly replaces earlier instructions allowing phone-order COD or immediate assignment of an unpaid extra. Self-service web/mobile COD remains governed by its separate branch policy.

## Staff: take the call and create the order

1. In **Orders → Create phone-assisted order**, look up the customer's phone number. Select the existing customer. For a first-time caller, create the basic caller record; enter their name and correct Nigerian phone number, and email if available. Do not create a duplicate account when an existing identity matches.
2. Enter the requested gas kilograms or goods, actual street address, configured coverage area and delivery slot. Review the authoritative price and delivery fee, then create the order once. The source is recorded as **PHONE_ASSISTED**, with your staff identity and reason. This does not debit the customer's wallet or use rewards.
3. The result displays **Phone order payment** and a private link. You can also open the customer profile, select that unpaid phone order and generate its link, or use **Send payment link** in the order/Dispatch preparation panel.
4. Select **Email** or **WhatsApp**. Confirm that the caller requested this transactional order/payment message and choose **Send payment link**. Copy the private link if using your approved manual delivery channel. Keep it private: possession permits access to this order's limited payment/profile page.
5. Read the actual result. **Queued / provider disabled / not sent** is not delivery. If an email address is missing, obtain and save it through the existing authorised customer-contact process, or use the caller's correct WhatsApp number and configured approved transactional template. Do not send a real message merely to test configuration.

The link expires after 24 hours. Generate a replacement when expired or revoked. Repeated generation while a matching link is valid reuses it; replacement revokes the older link. **Revoke this private link** stops further use and prevents its queued message from being sent. Revoking a link is not a refund, cancellation or reversal of money already paid.

## Customer: confirm details and pay

1. Open the complete private link from the business. App sign-in is not required for this single order.
2. Check the order reference, goods/gas amount and price. For a first-time customer, complete name, email and street address. Confirm the delivery details. The original phone number and configured delivery area cannot be changed through this link. Existing account email cannot be replaced through it.
3. Choose **Confirm details and continue to payment**. A corrected street address requires the business to confirm current coverage again. The link does not activate an account, reset a password or grant wallet/history access. Existing account-completion/sign-in remains a separate flow.
4. Review the provider payment quote, including any disclosed processing fee and final amount. Accept that exact quote and continue to the secure hosted checkout. If payment is not configured, the page explains this and keeps the order unpaid.
5. After checkout, return to EasyGas. The server verifies the provider's transaction, amount, currency, recipient and current order obligation. A browser success redirect alone cannot confirm payment. Pending or mismatched payments remain pending/under review. Refresh or contact the business with the reference; do not pay again to clear an uncertain result.

Once verified payment covers the order, it is confirmed once and becomes **Accepted**. Paid-order fulfilment does not stop just because the original link later expires. Existing fully-paid historical phone orders retain their canonical payment evidence; they are not charged again.

## Staff: prepare and assign after payment

Open the order and refresh its current state. An unpaid phone order cannot be assigned or fulfilled, even if the branch allows COD for self-service orders. **Send payment link** resolves the payment step; it does not mark anything paid.

After payment, prepare the order, confirm its current actual address against approved coverage, and assign an eligible driver with an active suitable vehicle trip. Admin can use **Deliveries → Assign vehicle to driver** without signing in as the driver. Use genuine odometer and on-duty details and your own password when requested. Drivers already handling another order can take another eligible order within real capacity and custody limits.

For tanker refills, the business does **not** register or inspect customer cylinders. The driver dispenses the requested gas at the address, records the actual metered amount and uploads a fresh, consented photo for that order and visit before completing the refill. No cash collection is needed for this prepaid phone order. Separate empty-cylinder products retain inventory/serial and handover controls. See [doorstep refills](doorstep-gas-refills.md).

## Extra phone order during the same visit

1. Open the original assigned/out-for-delivery order and choose **Extra order for this visit**.
2. Review the unchanged customer, address, original driver/trip, available acknowledged tank/product stock and **Additional delivery: ₦0**. Create the separate extra order once.
3. Send its own payment link. The new order remains **Placed / awaiting verified payment** with no driver assignment until the customer confirms details and pays. The original order/payment is unchanged.
4. When payment verifies, EasyGas rechecks the original driver, staff authority, trip, coverage, stock and release controls. It assigns the paid extra to that original driver when ready. If readiness changed, payment stays recorded and Dispatch receives a review reason; resolve it and assign within the original valid visit. Do not collect again.
5. The driver refreshes their workspace, acknowledges the extra and records its own dispensing/photo/handover. All linked orders and remaining custody must be resolved before trip end or vehicle change.

A different address, customer, driver/trip or a new visit is a normal separately priced delivery. A completed/cancelled original order cannot initiate another free visit. [Detailed same-visit guide](same-visit-orders.md).

## Configuration and recovery

| Requirement or warning | Responsible action |
| --- | --- |
| Private link cannot be created: secure storage unavailable | Deployment operator configures the existing server message-encryption secret securely. Never paste it into chat or a customer page. |
| Email is queued, not sent | Operator configures the approved SMTP transport/sender and existing email worker/enablement controls; verify actual provider delivery separately. Staff must not interpret queue acceptance as receipt. |
| WhatsApp unavailable / template missing | Configure the approved channel/provider, transactional template and valid recipient consent. Do not substitute marketing consent or an unrelated template. |
| Payment unavailable | Configure and independently approve the supported gateway policy/credentials and callback origin. This repository's integration remains test/sandbox-only; live merchant enablement is a separate, unpassed release gate. |
| Missing/expired/revoked link | Ask staff for a new link. Old tokens cannot be used as account passwords or app login links. |
| Address or price changed / invoice issued | Review the current obligation. A profile link cannot silently change a paid/invoiced amount, coverage area or same-visit destination. Use the authorised order/finance correction process. |
| Legacy unpaid COD phone order | Staff explicitly generates its payment link; the system switches that unpaid request to card prepayment. Existing cash/payment records require finance review instead of a second collection. |
| Provider says paid but EasyGas shows review/pending | Review the exact reference and provider/ledger evidence. Do not manually forge verified payment, bypass controls or ask the customer to pay twice. |
| Paid extra not auto-assigned | Open Dispatch, review the specific driver/trip/stock/coverage or permission blocker, resolve it and refresh. Verified funds remain recorded. |

Software acceptance uses disposable synthetic money, recipients, stock and photos. Actual email/WhatsApp delivery, live payment collection, native/physical acceptance and broader production NO-GO/import/retain-all gates remain separately tracked. See the [PPAY traceability matrix](../traceability/phone-order-payments-rtm.md) for executed evidence and current publication status. No new mobile binary is created by this phase.
