# SaaS interface polish — 29 November 2026

Published to the existing [EasyGas demo](https://easygas-client-demo.vercel.app). The release improves shared web dialogs, controls and dashboard loading while retaining EasyGas branding and business workflows.

Dialogs now render in a viewport-level portal, centred on desktop, phone, small-phone and landscape screens. Long content scrolls inside the dialog. Settings, Fleet, customer orders and referrals share viewport clearance instead of competing offsets. Existing unsaved-change and pending-submit guards remain active.

Buttons have consistent theme surfaces, focus rings, disabled states and 44px targets. Order Details has a record-specific accessible name. Financial cards use calm surfaces with readable text in both themes. Mobile order totals stay on one line.

The dashboard waits for its authorised financial and approval reads, then reveals the figures together. Refresh retains the current scoped snapshot with one refresh status. A failed read may retain labelled prior values only within the same identity and scope; first failures show unavailable rather than zero. A 401/403 clears protected data. Figures still come from the existing authoritative endpoints.

Browser testing also found and repaired customer-order scroll restoration. Ten customer/staff/public wrappers now share a reference-counted scroll lock. Nested “Keep editing” retains entries and the lock; final close restores scrolling. Navigation drawers and native context sheets retain their appropriate layouts.

## Executed evidence

- [Focused acceptance](focused-acceptance.txt): 26 passed, no failures or skips. Includes actual dashboard rendering, failures/revocation/scope changes, client-mounted order summaries, retained refill/product assertions, nested locks and exact source preservation.
- [Working-copy acceptance](workspace-focused-acceptance.txt): the same 26 checks pass after preserving unrelated authentication work and the two extra existing root assertions. [Working-copy types](workspace-typecheck.txt) pass.
- [Dialog/dashboard browser checks](browser/report.json): actual local Next.js/API with synthetic data; dialog geometry, focus restoration, nested discard and unchanged settings.
- [Workspace audit](browser/workspace-audit.json): 30 Admin routes plus Manager, Finance, Driver, Technician, Customer and Commercial workspaces; overflow, button and KPI contrast checks.
- [Public/customer checks](browser/public-customer-audit.json): nine public routes at two viewport widths, plus customer order centring and scroll restoration.
- [Hosted access checks](hosted-after.json): all seven roles and anonymous financial access match existing permissions; all seven verifier sessions revoked. Business snapshot hashes match before/after.
- [Hosted browser checks](browser/hosted-report.json): deployed dashboard loading/refresh and desktop/phone order controls, geometry, focus and scrolling. No business writes.
- [Source inventory](surface-inventory.json): 192 UI source files (118 web, 74 native), 966 button sites, 113 dialog sites and 133 loading sites. These are source counts, not 192 rendered/device scenarios.
- [Unchanged authority](unchanged-authority.json): all 436 backend/API/database/business-rule/native paths retain prior-release bytes. [Reviewed UI scope](reviewed-source-changes.json) covers 20 existing files and three additions.
- [Web types](typecheck.txt), [production build](build.txt) and native types passed. Native typecheck exited zero with no output; no fresh physical-native visual test is claimed.

## Release and preservation

[Release record](release.json) identifies the deployed source and rollback deployment. All 518 remote uploaded source hashes match the reviewed input ([candidate evidence](candidate-verification.json), [input manifest](deployment-input.json)). The candidate passed existing read-only schema guards and the production build before promotion to the existing demo. No migration, privilege, financial formula or native binary changed.

[Workspace preservation](workspace-preservation.json) records guarded mirroring into the user's existing branch, including the authentication stylesheet overlay. [Retained test cases](retained-root-tests.json) records the two extra root assertions kept intact. Root staging and unrelated work were preserved. TestFlight 0.1.0 (7) remains unchanged.

## Wider regression findings remain open

The exploratory whole-project run executed 1,333 checks: 1,260 passed, 39 failed and 34 skipped. All 38 pre-existing failure titles were reproduced on unchanged release 2841620 in a separate checkout. The one new CSS source-history failure was repaired and its focused check passes. The broad run preceded the final browser-driven scroll/placement repairs; it is exploratory evidence, not an all-green claim for the final source.

[Comparison](baseline-comparison.json), [full log](broad-regression.txt), [baseline first set](baseline-failures.txt), [remaining baseline](baseline-remaining.txt). Open checks include historical source/build/traceability manifests, native fixtures and legacy LPG/order/custody contracts. Business/security semantics were preserved. Conditional PostgreSQL skips and physical native/background/offline/provider checks remain outstanding. Original production NO-GO/import/retain-all decisions are unchanged.

The [requirements matrix](../traceability/saas-polish-20261129-rtm.md) retains all seven requirements: five bounded requirements verified and two partial because wider regression and physical-native acceptance remain open. [Phase validation](traceability-validation.txt) checks the actual evidence and denominators; route existence is not treated as completion.
