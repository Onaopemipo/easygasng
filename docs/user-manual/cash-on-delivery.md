# Cash on delivery: current business policy

26 November 2026. **Cash on delivery is OFF for now.** The current active Lagos setting on the client demo is `payment.cod=false`, version3. The existing Admin control remains available; no permission or approval rules were weakened.

## Change the policy as Admin

1. Sign in as **Business Owner/Admin** and open **Settings → Payments & Wallet**.
2. Check **Settings branch**, then find **Cash on delivery** in **Cash & settlement**. Searching `payment.cod` also finds it.
3. Choose the existing Update/Propose Change action. Set **Disabled** to keep cash off or **Enabled** only when the business decides to accept it.
4. Add the actual business reason, review, confirm and verify your own password if requested.
5. Complete whatever approvals the current card requires. On this demo the existing eligible Owner auto-approval policy activates the Owner's change; other environments may require independent review. Confirm **Active** and inspect the current value, rather than assuming a pending request is applied.

When off, checkout does not offer cash on delivery and the server rejects a stale/direct COD checkout request. Existing orders, payments, balances and receipt evidence are not rewritten. Existing unpaid COD orders need the authorised payment/review workflow before fulfilment; do not mark them paid or collect again merely to clear a warning.

The web checkout now clears an unavailable cash selection and removes misleading cash-payment wording. Card and Wallet remain subject to their own existing availability and verification controls; disabling cash does not itself activate either prepaid route. Wallet-shortfall guidance refers to another available method instead of promising cash.

**Every phone order remains pay-first**, including a same-visit extra with zero additional delivery fee, even if Admin enables COD later. The switch applies to eligible self-service orders only. No new mobile binary, database migration, payment-provider enablement or permission expansion is required. The backend policy takes effect for all clients; an older installed app may need refresh/reopen to reload choices, and the server still rejects a stale cash request.

See [setup guide](go-live-step-by-step.md), [phone-order payments](phone-order-payments.md) and [policy verification](../cod-policy/README.md). The standalone setup PDF describes COD as an optional future capability; this is the current policy addendum. Original production NO-GO, test-only Paystack and physical/provider/native/import/retain-all gates remain.
