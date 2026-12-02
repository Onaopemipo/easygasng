# Staff invitation secure storage

[Authoritative matrix](staff-invitation-storage-rtm.json). Five requirements remain in the denominator: four verified, one blocked, zero exclusions. The storage error is repaired on the hosted demo; actual SMTP delivery is not configured or accepted.

| ID | Implementation and executed evidence | Status |
| --- | --- | --- |
| SMSTORE-01 | `accounts.ts` transaction + `channel-messaging.ts` fail-closed AES-GCM. Missing/malformed key creation and resend rollback tests passed. | Verified |
| SMSTORE-02 | First 32-byte sensitive Vercel server key provisioned for shared demo environments, no overwrite or public variable. Provider flags and legacy mail metadata preserved. | Verified |
| SMSTORE-03 | Exact existing deployment redeployed: 453 source content IDs unchanged; stable Ready alias. Hosted synthetic driver invitation queued after reauthentication, no account/access created, revoked and mail cancelled, zero send attempts. | Verified |
| SMSTORE-04 | Authentication manual and Owner Settings technical hand-off updated, queue/delivery distinction and no-key-rotation recovery documented. All original holds preserved. | Verified |
| SMSTORE-05 | Actual approved-recipient SMTP receipt, invitation acceptance and operational access approval still need configuration and provider acceptance. Isolated transport tests do not satisfy this gate. | Blocked |

[Repair and limitations](../staff-invitation-storage/README.md), [14 executed tests](../staff-invitation-storage/evidence/storage-tests.txt), [hosted API acceptance](../staff-invitation-storage/evidence/hosted.json), [source/deployment proof](../staff-invitation-storage/evidence/deployment.json). No new mobile binaries, real invitations or provider enablement. Original commercial production NO-GO, import and retain-all decisions remain unchanged.
