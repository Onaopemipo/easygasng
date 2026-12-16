# Aurora design in the working EasyGas web app

This phase moves the approved design into the existing Next.js application. Existing order, customer, stock, finance, service, checkout and approval components continue calling the authenticated EasyGas API. The separate prototype runtime and its mock datasets are not loaded by the working app.

The release starts from `ebbad2251ae8d27944f1ca0a79fb4dd34544567a`, the latest released source. All347 existing API, business-rule and database files are pinned in `baseline-business-files.json`. A TypeScript AST regression compares existing form controls, event handlers and API call arguments against that commit. Existing role/branch/session, CSRF, sensitive-action, unsaved-change, record-retention and provider-mode behavior remains authoritative.

## Design implementation

- Local Plus Jakarta Sans fonts, Aurora’s default neutral/blue palette, white300px navigation,82px header, typography, controls and card/table treatment.
- All31 admin and15 customer routes retain their real page components; presentation families are mapped in `menu-map.json` and `packages/business-rules/src/aurora-design.ts`.
- Existing tables, search, filters, pagination, CRUD controls, detail popups, forms, customer cards, settings and storefront controls receive the shared visual system.
- The actual dashboard trend uses ECharts6.1.0 with authorised date/branch data and a real-data SVG/text fallback. This is the patched chart engine; no sample totals are substituted. Reduced motion and disposal/resize behavior are implemented.
- Dialogs retain existing close/submit/unsaved-change/nesting checks and focus lifecycle, with225ms entry and195ms guarded exit. Menus/drawers and controls use the reference easing and native transition durations.

## Acceptance and release

The real application was browser-tested against an isolated local database created through the existing service fixtures. This tests actual backend behavior without exporting production hosting secrets.Final settled-content checks cover all46 canonical routes at390,768 and1440px (138/138), with no page overflow, labelled loader or page alert. Initial HMR observations remain as historical evidence and are superseded by `final-admin-layouts.json`, `final-customer-layouts.json` and their hash-checked `browser-acceptance.json`. Order details, customer-ID phone lookup, mobile popups, admin/customer drawers, tracking details and light/dark mode were exercised.

Hosted verification uses the existing linked `easygas-client-demo` project and creates only verifier-owned sessions. It checks actual records/APIs, seven roles, anonymous/customer/field denials, malformed phone-order rejection and order/inventory/ledger/fleet/policy hashes. It performs no hosted business writes. The approved existing provider environment and flags are inherited directly by deployment; no secret export or production-data migration is required.

Targeted preservation tests, the production build, typecheck and zero-vulnerability runtime dependency audit pass. The full regression suite, current GitHub CI, candidate deployment and final stable-alias verification are tracked in the [requirements matrix](../traceability/aurora-working-app-rtm.md); gates remain open until executed evidence is retained. Early development observations and failed harness checks are not treated as successful acceptance. Next.js regenerated a development type file during local testing; restoring the committed file repaired the historical release-source regression. Its initial failure and successful rerun are both retained.

Deploy command: `vercel deploy --prod --skip-domain --yes --archive=tgz --scope onaopemipos-projects`. Candidate source is checked before promoting the existing stable alias. Rollback baseline: Ready deployment `dpl_5BTeVZcERP1nMykTwvYdsRZuXJzY`. Promotion must not change project environment, database contents, feature flags or provider modes.

The original workspace’s unrelated changes remain untouched in its original checkout. All production business-activation **NO-GO**, historical-import and record-retention decisions remain unchanged. This release changes the working web presentation, not those operational approvals.

## Mandatory CI dependency repair

The first CI run found transitive native dependency advisories. The repair pins css-what8.1.0 and semver6.3.2/7.8.6 while preserving every direct Expo/React Native dependency and the existing integrity-pinned picomatch override. The parser patch is checked against actual SVG descendant/child/attribute/structural selectors, CSS-delimiter injection, deep nesting and bounded crafted version ranges. See [CSS parser advisory](https://github.com/advisories/GHSA-4x64-245j-54h4) and [semver advisory](https://github.com/advisories/GHSA-rfgr-cjwv-66j6). Fresh-install native typecheck, five dependency compatibility tests and audit pass with zero vulnerabilities. No native bundle or binary is released. AURAPP-09 records this scope addition without dropping any prior requirement.

The full local run recorded1730 tests:1683 passed,43 skipped and4 environment failures. Three failures came from a cross-checkout dependency symlink; fresh installation passes all three. The fourth came from Next development regeneration of the historical type file; restoration passes its exact-source test. Initial failures remain retained alongside passing reruns; CI supplies the complete PostgreSQL-backed acceptance run.

Final browser checks found that legacy inventory width selectors targeted the overlay instead of its panel. The Aurora stylesheet corrects both inventory stock details and stock-operation overlays, preserving full viewport coverage and symmetrical margins. Six post-fix observations verify both dialogs at390/768/1440px; the existing138 page-content checks remain unaffected. The original four workflow observations are retained alongside the correction evidence.
