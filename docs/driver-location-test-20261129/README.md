# Driver location tracking test — 29 November 2026

**Result: daily driver tracking does not work end to end in the current workflow.** No product code or hosted business/location data was changed.

The ordinary office Start Day action creates an existing trip with location consent off. The driver GPS panel then says “GPS is off for this trip” and has no action to opt in. Starting another consented trip is correctly rejected because the daily trip already exists. The current demo has one active daily run and five open trips; none has location consent or a recorded position. The saved QA driver account has no active trip, so its read does not prove access as today’s assigned driver. No account was impersonated or reassigned.

The tracker is rendered only under Work → Earlier trip. Leaving that screen unmounts it; its cleanup calls stopDriverLocation. This contradicts the earlier documented intent to keep GPS running across driver screens.

Opening the current project on EasyGas First Sign-In QA (iOS26.5 / Expo Go) visibly produced a Metro startup error: react cannot be resolved from packages/ui/use-delivery-address.ts. No driver capture, movement, OS permission, physical/signed-device, background/lock or offline/reconnect journey passed in this audit. No real driver location was collected or published.

The automated checks do pass: backend branch/ownership/consent, stale/future/inaccurate points, delayed observation timestamps, replay, restricted sessions and withdrawal. Real driver-location callback source was executed against synthetic native adapters: valid timestamps are preserved, no token is stored in the lease, and expired/revoked/permission-denied capture is blocked. This does not exercise actual SecureStore, encrypted storage, Task Manager, GPS reception or battery behaviour.

Next fixes are explicit driver consent for the already-open daily trip; tracking lifecycle retained across ordinary driver screens; and preview module resolution. Existing stop, withdrawal, logout, lease expiry, account/branch restrictions and private location handling must stay. Then perform actual installed-device and office map acceptance. Do not enable location automatically or label old positions as live.

See [report.json](report.json), [executed tests](final-tests.txt), [read-only hosted observations](hosted-readonly.json) and the [updated existing GPS requirements matrix](../traceability/offline-driver-location-rtm.md). All four requirements remain in the denominator; the backend contract is the only verified requirement. Original production NO-GO and physical/provider/import/offline holds are unchanged.
