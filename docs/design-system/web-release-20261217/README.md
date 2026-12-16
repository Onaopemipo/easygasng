# EasyGas colour-system demo web release

The authorised web release is live at [easygas-client-demo.vercel.app](https://easygas-client-demo.vercel.app). The stable alias serves **READY `dpl_CcBynSYLCLj9HGniuasRVJtbvZht`**. No new mobile binary or export was built after the user's web-only instruction. This publication applies to the existing synthetic demo; operational production remains **NO-GO**.

## Executed release checks

| Check | Result | Evidence |
|---|---|---|
| Pushed source CI | **1,757/1,757 PASS**, zero failures/skips, run49842710438 at `d66972be00ffc4d4e689b7996bb538a460339e9c` | [official CI](https://github.com/Onaopemipo/easygasng/actions/runs/49842710438), [per-worker results/artifact digests](ci-49842710438.json) |
| Build, types and dependencies | All16isolated web workers pass production build/typecheck/audit; native type/dependency/config/audit compatibility passes and mobile export is skipped | [CI evidence](ci-49842710438.json) |
| Deployed source identity | All570remote archive members match the tested source; archive SHA1 `d64a6e297847e52b7f79518b6eb80f8d42905ac4` | [remote source proof](deployed-source.json), [final CI equivalence](final-commit-web-equivalence.json) |
| Stable promotion | Stable alias resolves to the verified READY candidate; promotion occurred after current full CI SUCCESS | [stable identity](stable-deployment.json) |
| Actual API preservation | Before/candidate/stable5/5 each; six existing QA roles,31owner menus, real reads, scope denials, malformed mutation rejected and unchanged business-data hashes | [before](before-hosted.json), [candidate](candidate-hosted.json), [stable](stable-hosted.json) |
| Live desktop/mobile |14bounded checks PASS; eight empty login/register theme/width layouts, orders, customer details, phone-order ID lookup and reconciliation | [sanitised live observations](stable-browser.json) |
| Public candidate contrast | Four actual desktop/390px light/dark homepage observations: no horizontal overflow or flat-text failures | [results and limits](browser-results.json), [public captures](browser/) |
| Cleanup | Six verifier-owned sessions revoked; browser QA session signed out; light preference and viewport restored | [session cleanup](cleanup-hosted.json), [browser restoration](stable-browser.json) |

The live order was opened with Enter; Escape returned focus to its initiating control. Customer buttons in the Orders and Customers tables load the canonical detail popup. At390px dialogs stay within the viewport. Phone-order lookup by public customer ID resolves successfully and never copies the ID into recipient phone: a customer without a saved phone has a blank input and explicit helper. Review remains disabled until required data is supplied. Reconciliation loads32actual documents with Create invoice, Manage drafts and per-document actions. No order, payment, invoice or other business record was submitted or changed by these release checks.

Login/create-account mode switching was observed in both themes and desktop/390px layouts. The stable auth browser console reported no errors. These observations do not assert network navigation timing or certify every hydration, overlay, artwork, role or assistive state. Staff captures and private credentials/session responses stay outside the pushed evidence; only previously reviewed unauthenticated homepage captures are included.

## Source, scope and acceptance

The570web files retain the corrected09e4e738candidate bytes and exactly match final CIcommitd66972be; later source work changes only operator/test/config compatibility or evidence.347backend/business/database pins and four historical review manifests remain unchanged. The already exercised launch-colour function was extracted unchanged to a resolvable Expo plugin path; source/config checks prove equivalence. This did not create a new mobile build or export. [Preservation evidence](source-preservation.json).

The [COL16matrix](../../traceability/global-colours-20261216-rtm.md) retains all25requirements/gates: **18verified,7partial,0excluded**. COL16-22 was reopened when CI failed and reclosed only after this complete successful run. COL16-06/09/10/11/12/13/23 remain partial, including spoken VoiceOver by explicit user direction. Native staff/state/overlay/keyboard, artwork/non-text/interactive contrast, large-text and specific invitation/payment-token visuals remain bounded by that matrix. Earlier operational production NO-GO, provider/physical/import/retention, five legacy table gaps and unrelated work remain preserved. The final evidence-only bookkeeping commit changes no application, test or workflow bytes from the successfully tested source.

All historical failures are retained in [CI history](ci-history.json), [first failed full run](failed-ci-49819777194.json), the source-seal continuations and the notes below. A missing6-guard upload packaging failure was corrected with unchanged guard files; no schema guard was bypassed. The earlier ready c136candidate was superseded after detecting a2.964:1light delivery-panel contrast defect. A light-only semantic colour correction passes the bounded rechecks. The rejected all-theme attempt and wrongly labelled viewport probes were not counted as passes.

Automatic review rejected an early promotion while full CI was incomplete. That action did not run and the stable alias remained unchanged. The same promotion was retried only after run49842710438completedSUCCESS; the prerequisite was then met. No approval bypass or environment/security change was used.

## Rollback

Previous stable deployment **`dpl_EMuYykgHLLtVXQPEfhBwbtE8PrDL`** is retained. An authorised rollback can promote that existing deployment with `vercel promote dpl_EMuYykgHLLtVXQPEfhBwbtE8PrDL --scope onaopemipos-projects --yes`. No database rollback or mobile rebuild is needed for this colour-only web release. Verify the stable deployment identity after any rollback.

## Retained pre-release history

The following entries describe the state at their original execution time; their pending/no-deployment wording is superseded by the explicit authorisation and executed outcome above.

# Authorised colour-system web release

Status: IN_PROGRESS. User authorised push/deployment to the existing EasyGas client demo on17December2026 and requested no new mobile build.37/37 final focused checks, web production build and typecheck pass; pushed-commit CI, candidate and stable verification pending.

Operational production NO-GO, all25COL16 requirements and7partial acceptance gates remain. See [acceptance report](../completion-followup/execution-report.md) and [matrix](../../traceability/global-colours-20261216-rtm.md). No mobile binary/export will be built in this release.

Pushed c136a2a; first candidate packaging failure retained and corrected by including six unchanged schema guards. Ready candidate matches570 source files and passes hosted5/5 checks for six actual QA roles. Candidate public auth preserves stable-origin restrictions. Final responsive browser check found six light-mode delivery-panel text contrast failures at2.964:1; a sealed colour-only correction is under validation. No candidate promotion yet.

The light-only correction passes12/12 focused source/traceability regressions and four desktop/390px theme observations with zero flat-text failures or horizontal overflow. Five artwork reviews remain bounded separately; this does not close overall contrast acceptance. Rejected all-theme local results are retained privately.

Full CI49819777194 finished1753cases:1743pass/10fail/0skip. Seven historical-config hash resolver failures, two nested config plugin serialization failures and one missing direct RTM evidence link were found. Existing colour-only mod function is extracted unchanged to a path-based plugin; exact old/current source seals and authority scope extended narrowly, retained37-case TAP evidence normalized with raw-log hashes. Source/config focused checks pass23/23; broader source-scope and final full CI pending. No native build/export. Web deployment bytes remain09e4e738.

Final local CI repair validation passes24/24, including the historical native authority source boundary, exact unchanged launch-mod function, dependency/source tamper negatives, shared/nested plugin resolution and RTM successful evidence checks. Final full CI uses Node22 built-in test sharding across four isolated VMs, each with its own PostgreSQL service and sequential test concurrency. All test files remain in the unchanged glob, fail-fast is false, build/types/audit run per worker and artifacts have distinct names. No mobile build/export.

CI49830529320 workers1/2 executed520/413cases with one evidence-path failure each: the matrix linked an uncommitted intermediate log. Replaced that link with the already committed passing24/24 source-validation log. This correction changes evidence metadata only; all app/test/workflow bytes remain76138394. All matrix implementation/test/evidence paths checked against the staged Git payload before repush.

Run49833039238: workers1–3PASS1319cases and build/types/audit; worker4cancelled at40minutes after369PASS/no assertion failures. New scheduling continuation uses16isolated workers and60-minute allowance; every existing test remains, plus one scope/tamper regression. All historical manifests unchanged. No application/deployed bytes or mobile build/export changed. Early promotion was rejected by automatic review while currentCI remained incomplete; stable alias was not changed.
