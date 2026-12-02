# Staff invitation encrypted-storage repair

Verified 24 November 2026 UTC / 25 November Australia/Brisbane against the existing [client demo](https://easygas-client-demo.vercel.app). The screenshot is an in-form error, not an email received by the colleague.

The demo had no `EASYGAS_MESSAGE_ENCRYPTION_KEY`. Staff creation queues an invitation link and temporary password as confidential mail; `channel-messaging.ts` correctly rejects storing these without an AES-256-GCM key. The enclosing transaction rolls back the invitation. This is independent of whether any provider is enabled. No plaintext fallback or application code change was appropriate.

A first cryptographically random 32-byte key was provisioned as a sensitive server variable for this project's production and preview targets, which share the demo data. An existing key was not overwritten. The previously published deployment was redeployed with current configuration. All 453 source content IDs match the previous verified release `3b5f4ff`; generated output function IDs changed as expected. Current Ready deployment is `dpl_Hne6S5yt7QMguBUisUTJtdWsdzoH`. Unreleased authentication redesign source and mobile binaries were not published.

## Verified acceptance

- Four focused suites passed 14 tests, with no failures or skips: missing/malformed key rollback, AES-GCM encrypted credentials, safe resend rollback, invitation acceptance/password replacement, access controls and transactional delivery/recovery contracts.
- The stable hosted API rejected an owner invitation before password verification, then successfully queued a labelled synthetic `.test` Driver invitation after verification. No credential was returned and no staff account or privileges were created.
- The synthetic invitation was revoked and its pending email cancelled with zero delivery attempts. One earlier harness run also created and revoked a synthetic invitation before correcting the harness's expected response keys (`ok` is an existing response field). Both audit records are retained; no synthetic invitation was accepted.
- All three pre-existing pending email metadata rows remained unchanged. Their bodies are intentionally hidden by the status API and were not read or certified as decryptable. No database secret was extracted. Existing provider switches remained disabled. Only test-owned sessions were logged out.

Evidence: [baseline](evidence/before-configuration.json), [secret provisioning metadata](evidence/secret-provisioned.json), [unchanged source and deployment](evidence/deployment.json), [14 executed tests](evidence/storage-tests.txt), [hosted acceptance and cleanup](evidence/hosted.json), [requirements matrix](../traceability/staff-invitation-storage-rtm.md).

## Remaining requirement: actual email delivery

**BLOCKED — SMTP is not configured, email sending and background jobs are disabled.** No real recipient was contacted. Secure queuing is restored, but the colleague still cannot receive and accept an invitation until delivery is configured. SMTP/provider acceptance and an actual approved-recipient onboarding journey were not executed. These remain in the matrix denominator.

The technical administrator must configure `SMTP_HOST`, `SMTP_PORT`, `SMTP_FROM`, `SMTP_USER`, `SMTP_PASSWORD` and `EASYGAS_EMAIL_ENABLED=true` in the authorised environment; require TLS 465 or STARTTLS 587. Use a verified sender and separately supervised `npm run worker`, with health/retry/uncertain-send monitoring. Review/cancel or reconcile older pending messages before enabling delivery. Preserve the storage key in the managed secret store and protected recovery process; rotating it without a ciphertext migration makes earlier encrypted messages unreadable.

With an approved test recipient, verify actual receipt, valid/expired/replayed links, temporary-password replacement, two independent access approvals and role/branch restrictions before operational use. No new staff account was created for the screenshot's recipient. The owner may check the invitations list and retry creation after delivery is ready, or resend an existing unexpired invitation using the authorised controls.

The original commercial production NO-GO, actual-import, retain-all, physical safety, provider/device and unrelated acceptance holds are unchanged. The existing Owner Settings PDF predates this targeted configuration addendum; its other findings remain valid. The updated source manual links this addendum.
