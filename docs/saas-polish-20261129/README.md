# SaaS interface polish —29 November2026

Shared web dialogs, controls and dashboard loading are repaired and locally verified. Existing-demo release verification is in progress. EasyGas branding and business workflows are retained.

The order dialog is rendered in a viewport-level portal, centred at desktop, phone, small-phone and landscape sizes. Long content stays inside the dialog; headers and existing action areas remain reachable. Settings, Fleet, customer orders and referrals use the same viewport clearance instead of competing demo-banner offsets. Existing unsaved-change and pending-submit guards remain active.

Buttons use consistent theme surfaces, focus rings, disabled states and44px targets. Order Details is a proper secondary button with a record-specific accessible name. Dashboard KPI cards use calm surfaces and readable text in both themes. Mobile order totals no longer break across digits.

The initial dashboard now waits for its authorised financial/approval reads and reveals the figures together. Refresh keeps the scoped snapshot visible with one refresh status. Failed reads keep labelled prior values only within the same identity and scope; first failures are unavailable, not zero.401/403 clear protected data. Financial values still come directly from the existing canonical endpoints.

A browser check uncovered a real customer-order scroll-restoration defect after moving the shared modal to a portal. Ten customer/staff/public wrappers now use a common reference-counted scroll lock. Nested “Keep editing” retains entries and scroll lock; final close restores page scrolling. Public navigation drawers retain their navigation layout; native context sheets retain their platform-appropriate form layout.

## Executed evidence

- [Focused acceptance](focused-acceptance.txt):24 passed,0failed,0skipped, including actual Dashboard rendering, failures/revocation/scope changes, client-mounted order summaries/daily states, nested lock ownership and exact source preservation.
- [Dialog/dashboard browser checks](browser/report.json): actual local Next.js/API, synthetic data, order/phone/settings dialogs, viewport geometry, focus restoration, nested discard and unchanged settings.
- [Workspace audit](browser/workspace-audit.json):30 owner-authorised Admin routes and mobile Manager/Finance/Driver/Technician/Customer/Commercial workspaces; actual rendered headings, overflow, default-button and KPI contrast checks.
- [Public/customer checks](browser/public-customer-audit.json):9 public routes at2 viewport widths, plus centred customer order details and successful scroll restoration.
- [Source inventory](surface-inventory.json):192 UI source files,118web/74native,966button sites,113dialog sites and133loading sites. These are source counts, not192 rendered/device scenarios.
- [Unchanged authority](unchanged-authority.json):436 backend/API/database/business-rule/native paths retain exact prior-release bytes; [approved UI-only scope](reviewed-source-changes.json). No migration, privilege, finance formula or native binary change.
- [Web types](typecheck.txt), [production build](build.txt) and [native types](native-typecheck.txt) passed. Native source is unchanged; no fresh physical-native visual test is claimed.

## Wider regression findings remain open

The exploratory whole-project run executed1,333 checks:1,260pass,39fail,34skip,0excluded. All38 pre-existing failure titles were reproduced on unchanged release2841620 in a separate checkout. One new CSS source-history check was repaired by extending the exact approved continuation; focused acceptance now passes. The broad run preceded the final browser-driven scroll/placement fixes and is retained as exploratory evidence, not a frozen-source all-green claim.

[Comparison](baseline-comparison.json), [full log](broad-regression.txt), [baseline first set](baseline-failures.txt), [remaining baseline](baseline-remaining.txt). Most open checks concern historical source/build/traceability manifests and old native fixtures; retained legacy LPG/order/custody contract tests also fail. No financial/security semantics were changed to make these pass. Disposable PostgreSQL-dependent skips and physical native/background/offline/provider checks remain in their original denominators. Original production NO-GO/import/retain-all decisions are unchanged.

[Requirements matrix](../traceability/saas-polish-20261129-rtm.md) retains all7 requirements and records these limits. Unrelated local authentication work and TestFlight0.1.0(7) are preserved.
