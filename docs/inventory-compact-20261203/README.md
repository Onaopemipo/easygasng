# Compact inventory workspace — 3 December 2026

Stock, vehicle manifests and movements now occupy separate views on the existing Inventory route. The default view uses neutral compact summaries, a single paged stock table and a horizontal search/filter toolbar. Product names open stock details; overflow menus contain record actions. Gas balances, valuation, alerts, advanced filters, movement details and existing stock workflows open focused dialogs.

Vehicle manifests retain their existing receipt, return, discrepancy and independent verification controls. Their compact view provides product details/custody in a dialog and record actions in overflow menus. Driver and delivery usages retain the component’s original layout. Existing receipt/adjustment/return/transfer/purchase deep links open the corresponding modal, and selected branch scope is passed into the existing form.

## Data and controls

Existing inventory.workspace, inventory.movements, inventory.export, manifest.summary and governed stock APIs remain authoritative. No migration or backend contract changed. A missing cost basis remains Unavailable. Failed refreshes label retained results and disable mutations; revoked access/changed actor clears scoped snapshots. Shared draft handling blocks closing an unsaved operation without confirmation and blocks dismissal while submission is pending. Essential form decisions and previous sensitive-action verification remain.

## Executed acceptance

- 51/51 focused inventory, finance, manifest, custody, shared workflow and source regressions passed.
- 7/7 current component cases passed, including exact manifest/version/verification context, branch selection, read-only roles, failed reads and actor changes.
- 14/14 final shared/source checks passed; current source seals reject unknown predecessors and altered CSS.
- 11/11 local browser cases passed: separate views, stock/custody/details, keyboard menus/focus return, search/advanced filters/movements, draft cancellation, desktop/mobile and dark theme.
- A disposable local receipt saved once, added two synthetic hoses and changed on-hand/reserved/available from50/7/43 to52/7/45. Canonical ledger readback matched. No hosted stock write was used for verification.
- Web types and the production build passed. Desktop1280px and phone390px layout checked; wide tables scroll internally without document overflow.

The initial isolated component test host needed a Next Link shim; the corrected host passes. The retained first-run log documents that test-environment failure. Detailed evidence is in [evidence](evidence/).

## Release and limits

Published at [Inventory](https://easygas-client-demo.vercel.app/admin/inventory), source `fd6c98f`, deployment `dpl_2XAAY9gH8XAkbEAX5QgZcDhLhaAe` READY. All550 uploaded source files match, with only the six reviewed web paths changed. Nine hosted read-only cases passed; no hosted stock mutations were submitted. Root integration preserves8651 pre-existing inputs, original HEAD and staging. GitHub push CI is still in progress at the last observation; it is separate from the passed local and hosted scope checks. This phase is a web UX change; no native build/export, new provider, real-data import, retention change or commercial production activation is included. Historical NO-GO decisions and broader feature acceptance gaps remain. See the [requirements matrix](../traceability/inventory-compact-20261203-rtm.md).
