# Application-wide web UX audit — 4 December 2026

The existing web application was audited for the lookup, form-state and presentation defects reported by the user. This phase repairs confirmed issues in 30 existing application files and adds one scoped stylesheet. It uses the existing data/actions and does not add native builds, migrations, providers or business authority.

[Traceability matrix](../traceability/app-ux-audit-20261204-rtm.md) retains six approved requirements and six gates. Existing production **NO-GO**, native/device, provider, physical, import and retention decisions remain in their original matrices and denominators.

## Audit coverage and limits

- [Current source inventory](current-surface-inventory.json): 210 TSX files (134 web including route entries; 76 native source files). The [initial inventory](surface-inventory.json) covered 200 component/native files; the final pass explicitly adds ten web route/layout entries. No initial evidence was replaced.
- [Web form dispositions](form-dispositions.json): all 80 form sites remain in the audit. Read filters, full-page forms, dedicated workflow guards and shared modal ownership are distinguished from confirmed missing guards.
- [Admin navigation](admin-routes.json): 31 workspaces, each checked at 1440 and 390 px after content loaded, using the production build on the final pass.
- [Public/customer routing](public-routes.json): all 41 catch-all routes checked at both sizes, including signed-in redirect and invalid/missing-link states. Home, activation/payment pages and real catalogue detail routes were checked separately; signed-out login/registration were also inspected.
- [Browser summary](evidence/browser-summary.json): 168 rendered route observations. Owner, customer, finance, driver and technician workspaces were inspected with disposable local fixture users. [Modal observations](evidence/modal-browser.json) cover compact desktop/mobile, dark theme and unsaved changes.
- Native source is inventoried and unchanged. Fresh iOS/Android builds and physical-device/provider/field acceptance were **not run** and are not inferred from web results. A route check is presentation acceptance, not proof of every financial/physical workflow; canonical regression tests remain separate.
- Empty/unpublished policies and guarded payment links were counted as observed states. They are not evidence of legal publication, live provider readiness or production approval. No real order, payment, message or policy was created during browser acceptance.

## Confirmed defects and repairs

| Finding | Repair | Implementation | Evidence |
|---|---|---|---|
| AUD04-F01: modal forms have nested panels and excessive vertical spacing | Scoped compact spacing, 44 px controls, responsive columns and reachable save action | `apps/web/app/form-polish.css`, `app/layout.tsx` | Desktop/mobile/dark screenshots and modal observations |
| AUD04-F02: visible blank selects and conditional policy state disagree | Initial values match the visible blank choice | `components/workflows.tsx`, `professional-services.tsx` | AUD04-CHOICE-ActionForm/ServiceForm |
| AUD04-F03: consent caption can say required without native required validation | Required consent is explicit; a false safety decision stays representable | Same shared forms | AUD04-CHOICE-ActionForm/ServiceForm |
| AUD04-F04: shared action can submit twice before render and collect disabled fields after confirmation | Synchronous mutex; snapshot before confirmation; release in finally | `workflows.tsx` | AUD04-SNAPSHOT |
| AUD04-F05: editable fields or back controls remain active during saves | Disabled fieldsets and modal pending markers | Shared service/action forms, image upload and dedicated forms | AUD04-SERVICE-PENDING, UPLOAD and LEGACY cases |
| AUD04-F06: cancelled customer detail read can reopen/replace the next modal | Generation guard for detail/deep-link requests; cancellable loading view | `customer-management.tsx` | AUD04-CUSTOMER-LATE |
| AUD04-F07: customer save failures and drafts have weak modal feedback | Error retained in same form; dirty and pending locks; duplicate mutex | Same customer editor | AUD04-CUSTOMER-SAVE and modal observations |
| AUD04-F08: hand-written modal forms omit pending markers | Mark driver assignment, incident, refund, testimonial, supply, stocktake, legacy receive and verification forms | Files listed in sealed source manifest | Current form inventory and full regression |
| AUD04-F09: upload can close or accept another submission mid-request | Pending/dirty guards, disabled fields, mutex, clear draft on success | `image-upload.tsx` | AUD04-UPLOAD |
| AUD04-F10: hidden routing/version labels can occupy grid cells | Hide wrappers while retaining input payload | `workflows.tsx`, scoped CSS | AUD04-HIDDEN |
| AUD04-F11: 34 business date displays depend on viewer timezone | Explicit Africa/Lagos timezone, preserving stored values and numeric formatting | [Exact site list](timezone-sites.json) | AUD04-TIMEZONE and read-only AST guard |
| AUD04-F12: vehicles and unpublished-policy views lack a page heading | Correct h1; compact embedded policies retain h2 | `fleet-workspace.tsx`, `policies.tsx` | AUD04-POLICY and route observations |
| AUD04-F13: empty service catalogue gives no useful next step | Honest empty state and contact link | `service-request.tsx` | AUD04-EMPTY-CATALOGUE |
| AUD04-F14: older cylinder/checklist/order/delivery forms allow duplicate submits or closing during saves | Pending markers, synchronous mutexes and disabled fields; checklist/cylinder dirty guards | `admin.tsx`, `professional-services.tsx`, `admin-order-details.tsx` | Four AUD04-LEGACY cases |
| AUD04-F15: cash-sale draft edits/removal are not guarded and Remove stays active while saving | Track dirty line/tender changes; pending modal lock; disabled Remove | `workflows.tsx` | AUD04-POS-DRAFT |

Paths in this table are under `apps/web/` unless otherwise linked. [Source manifest](source-changes.json) binds exact predecessor/current hashes; its helper rejects unknown baselines, altered manifests and modified CSS. No source files outside that manifest are application changes in this phase.

## Preserved behavior and rejected candidates

Fleet/manifest searches already use the corrected horizontal layout; the current inventory CSS overrides the older shared search class correctly, so no redundant search rewrite was made. Dedicated phone-order, inventory, settings and driver layouts remain authoritative. Existing role/branch checks, canonical customer identity/contact lookup, signed payment links, quotes, idempotency, consent, sensitivity-based verification, financial immutability, independent stock receipt and safety approval rules are retained.

Network-idle waits initially timed out on polling/SSE pages. Final checks wait for the specific route heading and loading state instead; this was an audit-method correction, not an application defect. Two early mobile reads captured transient headings; the final production-build pass replaced them with loaded-content observations. Temporary preview connection failure while restarting was resolved by opening a fresh audit tab after server readiness.

## Regression maintenance

The full regression run discovered stale test assumptions from prior phases: the authentication source guard now allows exactly the reviewed one-line Lagos schedule-date continuation while retaining the earlier QuickOrder/Cart boundaries; customer-order SSR tests bundle CSS as the app build does; and the unavailable inventory-value check follows the compact UI's current caption/modal without treating missing value as zero. The earlier inventory source test now follows the exact sealed audit continuation while retaining its unknown-baseline and CSS-tampering negatives. Earlier matrix metadata is normalised to the existing validator schema, retaining every original status/result, hosted negative observation and denominator. Existing business/security assertions remain. Initial failures and corrected reruns are recorded in executed evidence; they are not silently omitted.

Completed publication and test totals are recorded in the matrix and `evidence/`. Existing legacy CI failures/cancelled runs are retained as history; a current passing run does not certify physical/provider/native production acceptance.

## Completed release evidence

The existing [client demo](https://easygas-client-demo.vercel.app) points to Ready deployment `dpl_EHQkuexJrHeXwsSsSugVaLTbEMDP`. All555 uploaded application files match the reviewed runtime and regression commits; only31 approved web paths differ from the predecessor. The follow-up source-test commits change no application bytes. [Publication record](evidence/publication.json), [source verification](evidence/deployment-source.json) and [workspace preservation](evidence/preservation.json) bind the release.

The original default regression invocation is retained with1703 cases:1652passed,8failed and43skipped. All eight failed harness/metadata/source expectations are corrected in the38/38 passing rerun. All43 skipped cases were then executed and passed within55/55 disposable PostgreSQL-focused cases. This is composite evidence, not a relabelled clean first invocation. [Regression disposition](evidence/regression.json) retains the original failures and skipped names. Root acceptance passed17/17 new component/source checks and TypeScript. Hosted acceptance passed34 canonical read/denial cases and15 desktop/mobile/theme/modal observations.

At initial publication, web GitHub CI jobs were **IN_PROGRESS**; that snapshot is retained. The completed main run now passes1708/1708,with no failures or skips,plus production build,TypeScript and dependency audit (0 vulnerabilities). Native source/type/dependency/audit jobs pass; binary export is **SKIPPED**. These facts do not change the existing production NO-GO or physical/provider/native-device holds.

One extra diagnostic invoked legacy `approvals` without the UI's paging parameters and exceeded25seconds on a repeat. The current web and primary native owner screens already use paging. The actual hosted paged request passed in4979ms, and desktop/mobile Approval Centre rendered ten rows without error or root overflow. [Paged-read proof](evidence/approval-paged-read.json) retains the diagnostic; legacy bulk-reader performance is not certified by this UI release.

## Web CI completed

[Main CI run47163897701](https://github.com/Onaopemipo/easygasng/actions/runs/47163897701) is green:1708 tests passed,0failed,0skipped;production build,TypeScript and dependency audit pass. No additional application repair was needed in this continuation. The cancelled duplicate is retained separately. [CI/deployment proof](evidence/ci-final-verification.json) and [verified artifact](evidence/ci-final-artifact.json) bind this result to the exact tested commit and555 matching live application files. Documentation after the tested commit changes no application,test,workflow or build code. Existing production holds and the legacy unpaged-read diagnostic remain.
