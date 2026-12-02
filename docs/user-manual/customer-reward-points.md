# Add reward points to a customer

**27 November 2026 update:** Admin can now [add positive points directly](admin-reward-points.md), with no colleague approvals. The approval sequence below remains applicable to Finance requests, reversals and older saved requests. Admin uses **Add reward points → Review change → Add points**, with the same customer search and initial branch selection.

Open **Settings → Rewards & Retention → Points administration → Customer points adjustment**.

1. Enter the customer's name or full public customer ID (`EGC-…`) and select **Find customer**. Select the matching row. When names match, use the public customer ID to identify the right account.
2. Check the selected customer's name and public ID. Internal UUIDs are handled automatically.
3. Check **Customer branch**. If the customer has no branch, the Business Owner can select an active branch here. The branch will be assigned together with the points when the request is approved. For a customer with an existing branch, the form uses that branch and does not transfer the account. Finance can adjust existing customers within its own branch; initial branch assignment is an Owner action.
4. Enter a nonzero whole number of points. A positive value adds points; a negative value reverses points. Example: **100** adds 100 points.
5. Enter the adjustment reason and evidence reference (at least ten characters each), and the reason for the change. For an isolated demo test, label both reason and evidence clearly as a demo test; do not invent a purchase or receipt.
6. Select **Review change**. Check the customer, branch, points and supporting details, then **Submit for approval**.
7. Complete the existing independent Owner and Finance approvals. Points corrections do not qualify for the routine Owner automatic-approval policy. The customer branch and points do not change while the request is a draft or awaiting approval.
8. When the request is **Active**, check the customer's rewards balance. Points are not wallet money.

If the customer's branch or status changes before activation, the request will fail safely. Reselect the customer and submit a fresh reviewed request. A failed activation does not leave a branch assignment without its corresponding points entry.

A new adjustment starts with no customer selected and a blank points amount rather than reusing the previous adjustment. A failed lookup or branch change retains your form entries so you can retry. Revising an existing request keeps its original branch; start a new request to target another branch.

## Example for GY

Search for `EGC-F67BF504D0CE49B8A9C4ADD61A1EA5D6` and select GY. Lagos is now already assigned; check the displayed branch and enter `100` points. Admin reviews and adds points directly using the flow linked above. This example does not itself credit points.

This change does not activate live payments, messaging or production operations. Existing production NO-GO, provider, physical, signed-device, import and retention holds remain.


27 November branch-default update (deployed): [Lagos default and Admin branch editing](default-user-branch.md). New accounts and existing missing assignments use Lagos after migration084; explicit existing branches are preserved. Direct positive Admin points and staff/reversal approval policies are unchanged.
