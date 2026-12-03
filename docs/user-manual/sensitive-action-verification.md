# Confirming sensitive actions with your password

EasyGas asks for your current password again only when a sensitive action needs recent identity verification. Verification lasts five minutes in the current signed-in session. Sign-in, roles, branch access, approval and operational safeguards still apply to every change.

Routine changes do not need another password:staff display names, driver availability, normal dispatch assignment and reconciled trip changes, vehicle names and fuel estimates, measured daily gas records and balanced close, stock receipts/transfers, low-stock alert thresholds, SLA timing, editorial content and inactive drafts.

Confirmation remains for account/access changes, private-data exports, financial approvals and payments, issued financial documents, stock corrections/write-offs, safety qualifications, LPG suitability and approved vehicle capacities, and closing-stock discrepancy overrides. A vehicle's name can save directly; changing its approved capacity prompts only when you choose Save. Creating an unverified vehicle entry needs no confirmation; approving LPG suitability does.

Complete the form normally. If the server requires recent confirmation, the shared **Verify your identity** dialog appears. An already-current confirmation may be reused within the same signed-in session. Routine read-only inspection of staff privileges is password-free for authorised admins; changing those privileges still requires confirmation.

1. Complete the form and choose its normal action.
2. If the verification dialog opens, enter the password for the account currently signed in. Use **Show password** if needed.
3. Choose **Verify and continue**. EasyGas verifies your identity and continues the exact request you submitted. Your entered form details stay in place.
4. If the password is wrong, the dialog explains the problem, clears only the password and puts the cursor back in the password field. Enter it again. Too many failed attempts require waiting before another attempt.
5. Choose **Cancel** or press Escape to stop. Review the form before trying again; cancellation does not submit the sensitive action.

Do not switch accounts or navigate to another page while confirming an action. If your account, session or page changes, EasyGas stops continuation and asks you to refresh and review the action. If verification expires again, verify again when prompted. Do not assume a connection failure means an action failed: check the current record before repeating it.

| Message or situation | What to do |
| --- | --- |
| Password verification failed | Enter the current account password again. Your other details are retained. |
| Verification cancelled | Review your entries and choose the action again when ready. |
| Account, session or page changed | Refresh, check the account and branch, and review the current record. |
| Account has no permission / another branch | Ask the authorised person for that branch. Re-entering a password cannot grant access. |
| Qualification, approval, vehicle or meter requirement | Follow the stated operational resolution. Password confirmation cannot satisfy those requirements. |
| Version conflict / record changed | Reload the current record and review the differences before submitting. |

This applies to web Admin, Inventory/finance, Service Manager, Driver, Technician, Customer and Commercial accounts only where the server requires verification. The client demo uses synthetic data; verification does not authorise live payments, safety certification or production release.

## What the updated dialog looks like

![Password confirmation on the published client demo](../sensitive-action-verification/evidence/desktop-verification.jpg)

The same compact dialog protects sensitive exports and access changes. Merely opening the authorised staff-privileges view no longer requires another password.

![Phone layout after an incorrect password](../sensitive-action-verification/evidence/phone-verification.jpg)

On a phone, the required field, error, Cancel and Verify and continue remain visible. The password is cleared after an unsuccessful attempt; other form entries remain in place.
