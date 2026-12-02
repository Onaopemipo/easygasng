# Branch setup SaaS presentation —3December2026

[Matrix](../traceability/branch-setup-design-20261203-rtm.md) · [Exact three-path source continuation](source-changes.json)

The page now has one card and a clear hierarchy: branch/refresh controls with one primary assignment action, a readiness summary/progress indicator and four compact checklist rows. The duplicate wrapper, repeated Branch setup/checklist headings, large2×2 cards and repeated assignment/trip actions are removed. Missing operational requirements expand only when needed. Full readiness still means branch prerequisites, not permission to fulfil every order.

The scoped CSS module supports desktop and phone rows,44px controls, keyboard focus and the existing light/dark palettes. All unknown/loading/error/branch-change behavior stays in the original cancelled/generation-guarded read flow. Permission-aware links, registration guidance and release messages remain honest. Existing assignment and trip-management dialogs retain their server checks and are opened only by explicit clicks; no automatic assignment, permission, stock, payment, consent or release change is introduced.

35 targeted checks pass,0failures/0skips, including real PostgreSQL races and retained role/branch/release/custody controls. Ten component checks overlap this35. Earlier failed development attempts are retained as nonfinal evidence: two old JSON-text expectations were resolved by preserving a single readiness text node; a new host shim initially lacked useModalClose and was corrected without changing product logic.

Five actual CUA browser cases on a synthetic loopback Next.js fixture cover desktop,390px phone, dark palette, original assignment dialog and original trip dialog. At1280×720 the new panel is about631px high. At390px, document width is390px and panel width358px, with four rows and one assignment button. The dark check found a global footer background collision; the module now specifies the correct surface explicitly. Final dark/footer colors were observed. Temporary viewport/theme changes were restored. Canonical vehicle/day/gas-stock records remain unchanged; no form mutation was submitted.

[Browser observations](evidence/browser-results.json) · [canonical state](evidence/canonical-state.json) · [desktop](evidence/desktop.jpg) · [dark](evidence/dark.jpg) · [phone](evidence/mobile.jpg)

Web build/types, final source/matrix and preservation results are recorded in final acceptance. Two existing client components and one new scoped stylesheet are the entire application delta. Earlier sealed manifests, unrelated work and native/backend/schema inputs remain. No new native binary, hosted rollout, provider activation, real business/financial/stock mutation or actual import occurred. Original production NO-GO and retain-all/full physical/assistive/provider/business/hosting gates remain. The hosted demo still needs a reviewed web rollout for this presentation.
