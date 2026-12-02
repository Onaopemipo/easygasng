# Signing in and recovering an EasyGas account

Use **Sign In** to enter your email or activated, verified Nigerian phone number and current password. The eye control shows/hides the password. All account passwords use 8–128 characters. A successful response opens the workspace permitted by your actual account; public registration never selects a staff role.

**Create Account** asks for full name, email and password. Follow the actual server confirmation; the app does not claim verification before the server confirms it. Existing staff invitations must be accepted using their original email link. On first sign-in with a temporary password, enter a different new password to finish setup. Staff access and approval remain controlled by authorised administrators.

Choose **Forgot password?**, enter the account email and select **Send Reset Link**. The same generic message appears whether an account matches. Provider/configuration failures remain errors; a confirmation is not a promise that mail has been delivered. Check the requested email and spam folder. Resend limits still apply; repeatedly tapping does not bypass them.

Open the reset or verification link in EasyGas. If needed choose **Open an account link** on Sign In or Create Account and paste the complete link manually. Only trusted EasyGas origins/app schemes and valid link formats are accepted. Never share the link, password or verification code. Links expire and can be used once. An expired/used reset link requires a fresh request. After resetting, sign in again; existing session revocation rules remain in effect.

For a phone-assisted order, use the issued account-completion link and requested possession code before private order details are shown. Review the applicable terms and complete the existing account; a phone number alone cannot grant access or merge identities.

If a request times out, it may already have completed. Check by signing in or request a fresh account link before retrying. The app never retries authentication automatically or claims offline sign-in success. Non-sensitive entries remain on recoverable errors; password values clear when leaving authentication. Back returns to Sign In/guest browsing, and native bottom tabs return after leaving the authentication presentation. Existing cart, checkout draft and introduction preferences remain governed by their original flows.

Light/Dark/System reuses the existing appearance preference. Web auth has the theme control; native appearance remains in the existing app settings. Scroll when the keyboard or large text requires extra room. Apple/Google sign-in are omitted because this version has no verified existing provider integration.

This redesign is local source/preview work; it has not replaced the deployed website or current TestFlight/store binary. [Verification and release matrix](../traceability/auth-redesign-rtm.md).

On startup, a slow product catalogue does not prevent native sign-in. An unavailable web session check offers **Retry session check**. A corrupt saved cart cannot grant access or stop identity restoration; current product/checkout validation is still required before ordering.


On mobile, Back from recovery or an account link returns to Sign In. Back from Sign In returns to the previous guest page, including a saved checkout step; it does not reopen an old recovery/link screen. Back from Create Account returns to Sign In first. Larger text simplifies decorative artwork and keeps the form scrollable. On Android, scroll the authentication form when the keyboard reduces the visible area. You can submit Sign In or Account recovery using the keyboard’s submit key or the form action. Sign out from My Account; opening Account afterward requires Sign In again.

## Supplied demo logins in Expo Go

Supplied `@demo.easygas.invalid` staff accounts belong to the shared client-demo backend, `https://easygas-client-demo.vercel.app`. An Expo Go preview connected to a private local fixture uses different accounts; a generic incorrect-credentials response there does not mean the hosted password expired. The 8086 preview was reconnected to the shared demo after the supplied driver account failed against local API 3140. Reload the Expo Go project before retrying with the existing supplied password. No password reset or new iOS binary is needed for this configuration correction. TestFlight 4 already uses the shared demo backend; its configuration was not changed by this repair.

Keep local fixture credentials and hosted demo credentials separate. See the [verified driver-preview repair](../driver-login-investigation/README.md) and [traceability](../traceability/driver-preview-login-rtm.md). These synthetic `.invalid` addresses are login identifiers, not deliverable email inboxes.

## Staff invitation storage and email delivery

If **Send Staff Invitation** reports **Secure messaging storage is not configured**, the server cannot encrypt the invitation link and temporary password. This is a deployment configuration issue, not a mistake in the colleague's details. The failed creation is rolled back; after the technical administrator corrects the configuration, check the invitation list and retry once. Resending a previous invitation without a valid key also rolls back, preserving the previous invitation.

The technical administrator must configure a server-only `EASYGAS_MESSAGE_ENCRYPTION_KEY`: 32 cryptographically random bytes encoded as exactly 64 hexadecimal characters. Confidential invitation/recovery email needs this key even when SMS and WhatsApp are disabled. Store it in the deployment secret manager, redeploy the intended release and verify a controlled invitation. Never put the key in public/mobile variables or replace an existing key without a migration and recovery plan for encrypted messages.

The client demo's missing key was repaired and verified on 24 November 2026 UTC (25 November Brisbane). **Invitations can now be queued securely, but this demo still does not send email.** Email sending, SMTP credentials and supervised delivery processing require separate setup and acceptance. A queued invitation is not a delivered email or an activated staff account. See [repair evidence and remaining delivery gate](../staff-invitation-storage/README.md).

For usable staff onboarding, configure an approved SMTP sender using TLS, enable transactional email in the authorised environment and run a supervised worker. Review existing queued messages before enabling delivery. Test with an approved recipient, confirm actual receipt and acceptance, replace the temporary password, then complete the two independent access approvals. Do not create a second account to bypass an existing invitation; use its authorised resend/revoke controls.
