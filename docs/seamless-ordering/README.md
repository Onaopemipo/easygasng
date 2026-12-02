# Seamless ordering continuation

Approved priority order: customer address/pin capture; connected phone-order/payment-link/Dispatch flow; simple driver actions through delivery and reconciliation. [Operating manual](../user-manual/seamless-ordering.md), [requirements matrix](../traceability/seamless-ordering-rtm.md).

## Recorded scope changes

- SEAM-01/02 adds explicit address-bound customer pins to checkout, saved addresses and private phone profiles. No default location is treated as a confirmed pin. Existing protected staff destination confirmation remains for legacy orders. Pin confirmation does not waive business coverage review or create a signed-in/verified account.
- SEAM-03 adds terminal-order repetition with fresh prices, date/window, payment and operation identity. No old payment, invoice, capability or delivery code is copied. Native uncertain checkout journals and unrelated carts are retained.
- SEAM-07 explicitly supersedes the former requirement to advance accepted/paid-placed orders through separate preparation dialogs before driver selection. The dispatcher’s actual assignment action now prepares and assigns atomically, retaining the canonical final gates and history. Ready status is advisory; final writes revalidate.
- SEAM-08 explicitly supersedes the routine typed pickup note and separate pickup/departure buttons asserted by PICKUP-INPUT and DLOAD-WIRING. Actual driver load attestation remains explicit; the complete unchanged manifest, acceptance, payment, equipment/custody, role/branch and version checks remain. PICKUP-GUARD still exercises the legacy API guard. No stale physical departure is automatically replayed offline.
- SEAM-09 replaces driver next-action copy and customer status presentation only; canonical history, metering, consented proof, exception reasons and independent return/trip gates remain authoritative.

Exact current software changes are recorded in `reviewed-source-changes.json`. Original phase manifests/hashes remain immutable; `reviewed-seamless-source.mjs` validates the exact previous hash before extending source evidence. The inventory of 79 sensitive verification sites retains its IDs/conditions while source line references are regenerated. No database migration, new native binary or live provider activation belongs to this phase.

## Verification boundaries

Software tests use disposable synthetic PGlite fixtures and actual service/component handlers. Payment journey tests use a deterministic provider stub, not real money. Native JavaScript exports are not signed mobile builds. Browser verification uses the isolated loopback preview; no customer messages are sent. Public commercial production remains NO-GO. Source review, broad regression and demo release evidence are recorded separately as they finish.
