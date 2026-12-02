# Add customer reward points as Admin

Admin can now add positive reward points directly. **No Owner/Finance colleague approvals are required for an Admin addition.** The Admin role uses the existing Owner identity internally; this does not grant direct-add authority to other staff.

1. Open **Settings → Rewards & Retention → Points administration → Customer points adjustment → Add reward points**.
2. Search by the customer's name or full public `EGC-…` customer ID, then select the intended customer. Matching names show distinct public IDs.
3. Check the branch. If the customer has no branch, choose their active branch here. The branch and points will be saved together when you confirm. Existing branches are retained.
4. Enter a positive whole number of points from **1 to 1,000,000**. Fill in the reason and supporting evidence/reference. A genuine Admin goodwill instruction is a valid description; do not invent a purchase or receipt. The general reason for the change is also retained in the audit.
5. Select **Review change**, check the customer, branch and points, then select **Add points**. The points apply immediately after the server checks the request. You may be asked to verify your password again; you do not need another person to approve.
6. The success message shows the points added and the new balance. The customer can see the balance and adjustment in their existing rewards account. No monetary wallet credit is created.

For GY, search `EGC-F67BF504D0CE49B8A9C4ADD61A1EA5D6`, choose the actual missing branch, enter the intended points and complete the details. This guide does not itself assign a branch or add points to GY.

## Review the audit trail

Select **View points audit trail** on the points setting, or open **Audit History**. Search the customer's name or public ID. Find **Reward points added** and expand **View points addition**.

The record shows the customer, Admin actor, branch, points added, balance before/after, reason, evidence reference, operation reference and time. The ledger and audit records are append-only.

## Retry and existing requests

If the connection drops after saving, the form checks the saved result. If the outcome cannot yet be confirmed, keep the form open and retry **Add points** without changing the request. The same request cannot credit twice. Do not create a replacement addition until the original result is known.

Point reversals (negative adjustments) and requests made by other eligible staff retain the existing independent approval rules. Existing saved/pending approval requests keep their original history and policy; they are not automatically credited. Withdraw any obsolete pending request before creating a replacement direct addition, to avoid two separate awards.

Existing branch transfers, programme economics, earning/redemption flags, payments and production readiness are unchanged. Prior production NO-GO, provider, physical, native, import and retain-all holds remain.


27 November branch-default update (deployed): [Lagos default and Admin branch editing](default-user-branch.md). New accounts and existing missing assignments use Lagos after migration084; explicit existing branches are preserved. Direct positive Admin points and staff/reversal approval policies are unchanged.


27 November2026 actual demo acceptance: GY received a labelled100-point test credit,0→100, with one audit and no duplicate on retry. At the user’s request, native acceptance used Demo QA10Nov customer instead of GY; its separate100-point credit appeared in iOS EasyRewards after **Refresh rewards**, including the+100history entry. GY’s app session was not tested. See [test and screenshots](../traceability/gy-reward-test-rtm.md).
