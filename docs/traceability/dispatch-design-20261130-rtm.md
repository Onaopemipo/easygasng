# Dispatch Centre redesign — 30 November 2026

| ID | Approved requirement | Implementation and authority | Executed acceptance | Status |
|---|---|---|---|---|
| DSP30-01 | Compact Today with separate Tracking, Fleet/history and Setup views | dispatch-centre.tsx; daily-delivery.tsx; saas-ui.css. Existing daily runs and dispatch/fleet sources. | DSP30-WORKSPACE, local view checks and DSP30-LIVE-RETENTION: views separate visually; hidden live daily state and search persist. | VERIFIED_COMPLETE |
| DSP30-02 | Focused modal forms, local errors and safe cancellation | daily-delivery.tsx; daily-ready-queue.tsx; shared unchanged Modal lifecycle. Existing versioned day/weight APIs. | Actual start/add/close/breakdown, wrong-password retry, unsaved recovery, centered dialog and390px bounds.2canonical record checks match saved weights. | VERIFIED_COMPLETE |
| DSP30-03 | Searchable five-row queue with office assignment/reservation and order modal | daily-ready-queue.tsx; dispatch-centre.tsx. Canonical paid queue and exact order IDs. | DSP30-QUEUE and actual page/search/detail/explicit assignment.6kg reserved once; reads/navigation never assign. | VERIFIED_COMPLETE |
| DSP30-04 | Preserve security, scope, retry identities, routes and measurements | Existing role/branch/reauth/version/idempotency/backend controls; reviewed four-file UI continuation. | DSP30-SCOPE/SOURCE;1489regressions;3tamper negatives; candidate/stable6each;5live browser cases;534uploaded files match. | VERIFIED_COMPLETE |

Coverage:4/4implemented and verified requirements;1/1critical requirement;1/1route;4/4gates;0exclusions. These are bounded redesign figures, not whole-project completion.

[Full machine-readable mapping](dispatch-design-20261130-rtm.json) · [Release report](../dispatch-design-20261130/README.md).

No outstanding work within this bounded web redesign. DF29-01, DQR30-01/02 and their original denominators remain. Existing production NO-GO, hosting/provider, physical/signed/offline/native, import and retain-all holds are preserved. No schema migration or iOS binary change.

## 3 December presentation continuation

[BS03](branch-setup-design-20261203-rtm.md) replaces nested Branch setup cards with one compact readiness/checklist panel. Manual assignment, role/branch/release/custody checks and original IDs/gates remain. New local presentation evidence is separate from historical hosted acceptance; no new hosted rollout or native app build.
