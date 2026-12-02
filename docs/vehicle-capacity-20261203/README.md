# Vehicle capacity and Admin management — 3 December 2026

[Traceability](../traceability/vehicle-capacity-20261203-rtm.md) · [Exact two-file source continuation](source-changes.json)

The daily Add gas control now disables at zero spare capacity and explains the recorded vehicle limit. Over-capacity and unavailable records receive distinct guidance. Headroom is calculated from integer grams of actual expected gas, including gas committed to orders. A refreshed full/unknown day disables an already-open form and removes its impossible number range; direct submit cannot invoke reauthentication or mutation. Close-day actions stay available. Normal positive headroom, including1g, remains usable.

Admin has a direct **Manage vehicles** link on the daily card. In **Delivery & Services → Vehicles**, Register vehicle creates a separate record for an acquired vehicle. Details, Edit, Delete and Restore stay beside the vehicle name in the first table cell. Edit changes the approved gas capacity in kilograms. Restore opens the retained inactive record with Active selected; the usual verified update handles it. No duplicate CRUD endpoint or schema was introduced.

For a capacity increase, close the delivery day, end its trip and reconcile stock first; then use Edit and set the actual approved capacity. This preserves the existing safety rule for a vehicle currently in use. Updating capacity does not add gas, create stock, change past measurements, automatically assign orders or alter current reservations. Delete removes active use and retains trip/gas/audit history; Restore reuses the original identity. Current Admin/explicit grant, branch scope, password verification, idempotency, stale-edit and in-use/custody checks remain authoritative.

## Local acceptance

46 targeted tests pass with0failures/0skips, including separate PostgreSQL connections, actual shared form components and canonical daily/vehicle operations. New tests cover full, over-limit, unknown, stale-refresh and1g boundaries; denied controls; and increasing idle capacity, opening the next day at the new limit and choosing a newly registered vehicle. The original28-case narrower run and five focused cases overlap this46 denominator.

Five CUA cases on the real local Next.js UI passed: full-vehicle disabled control/message, registration45kg, edit60kg, recoverable deletion and restoration. A separate canonical read verifies the restored ID/capacity, gas_stock500000g/reserved100000g and unchanged open100kg day. The fixture is synthetic and loopback-only; no hosted vehicle or real stock changed. [Observed cases](evidence/browser-results.json), [canonical state](evidence/canonical-browser-state.json), [full vehicle](evidence/full-vehicle.png), [vehicle controls](evidence/vehicle-crud.png).

Web build and types plus final source/traceability results are recorded in the final acceptance evidence. Source changes are limited to two existing web components, with an exact committed predecessor for each. Older source manifests/seals and the earlier offline work remain intact. Unrelated work, native app source/configuration and signed artifacts are preserved. No new iOS/Android build, hosted rollout, provider activation, real financial/stock mutation or historical import was performed. Existing production NO-GO and retain-all decisions remain. Hosted acceptance stays separately unverified in VC03-05.
