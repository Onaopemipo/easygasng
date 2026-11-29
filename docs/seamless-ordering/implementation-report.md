# Seamless ordering implementation and acceptance

The approved priority order is implemented in the existing EasyGas system: address/pin capture, the connected phone-order/payment/Dispatch journey, then driver departure, measured supply, proof and reconciliation. [Manual](../user-manual/seamless-ordering.md), [matrix](../traceability/seamless-ordering-rtm.md).

## Resulting behaviour

- Customer web/native checkout and the private phone page collect an explicitly confirmed, address-bound destination. Matching saved pins are reused; street/area changes invalidate them. A returning phone caller’s saved pin is offered without creating a destination until they confirm the current order. GPS permission denial has a manual-link/coordinate alternative. Web maps load on demand.
- Order again copies editable quantities and delivery details from the customer’s own completed/cancelled order into a fresh checkout. Current pricing, availability, date/window and payment are reviewed again. Unrelated carts and unresolved native checkout journals are preserved.
- Staff find/add the caller, review the quantity/price and stay in the same dialog to share one private profile/payment link. Opening a WhatsApp/email draft does not claim a message was sent. Existing encrypted provider queues remain available separately. Reopening an existing link retains its recipient-specific sharing actions and does not mint another capability.
- Dispatch separates unpaid orders, assignable orders and exceptions. Missing address coverage has a direct, versioned review action. A paid placed/accepted order can select a driver; explicit assignment prepares and assigns in one transaction. Ready drivers appear first; blocked drivers retain compact details. Another active assignment alone does not disqualify a driver.
- The driver accepts without routine text, explicitly checks the real load, then starts delivery with one atomic/idempotent pickup/departure action. Arrival and measured supply avoid routine prose. Actual measurements, physical confirmations, photo description/consent, proof, payment, qualification and exception reasons remain required.
- Existing trip/load readiness is reused. Independent return receipt, measured discrepancies, finance/stock reconciliation and trip-end/vehicle-change gates remain. Customer-cylinder registration/inspection is not introduced.

## Authority and security

Uses existing orders, account_addresses, dispatch_destinations, phone-order capabilities, verified payment ledger, delivery attempts, equipment/custody and trip records. No migration or new database permission is added. Customer pins do not approve business delivery coverage or create authenticated/verified accounts. The existing staff manual destination action retains its protected verification requirements.

Phone order fingerprints are calculated from the authoritative re-read JSONB row after address updates, avoiding JSON key-order false conflicts. Same-visit extras retain their original driver/address and zero additional delivery fee; each phone order still requires its own verified payment. No physical departure is silently queued for offline replay.

The new departure transaction reuses canonical pickup and transition checks, validates the exact current manifest and assignment version, and rolls back pickup evidence if the final departure write fails. Existing HTTP operation identities, role/branch/ownership checks, expiry/revocation, proof and financial controls remain.

## Executed evidence

The final evidence directory contains the complete regression transcript; focused service/component suites; real native repeat-checkout and draft recovery checks; restricted-server-role saved-pin/profile/destination checks; web/mobile type checks; a successful isolated web build; and current iOS/Android JavaScript exports. The exports are not mobile binaries.

[Actual browser steps and limits](evidence/browser-acceptance.json) and [canonical readback](evidence/browser-final-state.json) distinguish the browser’s delivered result from provider and physical-operation claims. Service tests execute the full phone payment → assignment → acceptance → actual departure/arrival APIs → metering/proof → completion → independent return/reconciliation → trip-end path. Same-visit prepaid extras, stale/foreign/missing-confirmation requests, rollback and idempotent retries remain tested.

[Exact upload scope](evidence/upload-scope.json) binds480 hosted source files:29 changed,6 added,445 retained,0 removed. All original published source remains. The current root native changes are separately hashed in [the phase manifest](reviewed-source-changes.json); historical source manifests are retained through an explicit continuation rather than overwritten. The79 existing sensitive verification sites retain their identities and conditions with updated line references.

## Release and limits

The reviewed candidate is checked for exact uploaded source, Ready identity, denied unsafe/unauthorised requests and unchanged orders, bookings, stock, ledger, policies and fleet snapshots before stable publication. Final stable identity and cleanup results are recorded in `evidence/release-verification.json`.

Only the existing client-demo web alias is in publication scope. No real customer message, payment, delivery, stock movement, trip change, provider activation, schema change or new native binary is performed on the hosted demo during verification. TestFlight is not updated by a JavaScript export; the native source is available through the existing Expo Go preview.

The full suite keeps environment-dependent skips visible, including independent PostgreSQL concurrency tests that were not executed without an explicit disposable PostgreSQL environment. Native foreground location/map behaviour is exercised through real component callbacks and JavaScript packaging; this is not new signed/physical-device acceptance. Existing public commercial production NO-GO, actual-import, retain-all and live-provider/physical/signed-device gates remain open in their original matrices. Local testing does not override them.

## Final result

Published to [the existing client demo](https://easygas-client-demo.vercel.app), final Ready deployment `dpl_JASNijXABVrByNMEThnFVnExg5rg`. Final frozen regression:1356 executions,1321 passed,0 failed,35 skips. All11 approved software requirements and11 gates are verified without excluding the outstanding wider production/provider/physical/native gates. Candidate and stable probes preserve business snapshots; verifier-owned sessions are closed. [Release record](evidence/release-verification.json).
