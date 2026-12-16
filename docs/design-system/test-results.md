Latest authorised web release: [release evidence](web-release-20261217/README.md). CI1,757/1,757PASS,0failures/skips; live hosted5/5 and14bounded desktop/mobile checks pass. Existing demo deployed,570source files match. No new mobile build/export. Seven broader acceptance gates and operational production NO-GO remain. Earlier execution records below are historical.

Current continuation: [executed device/web report](completion-followup/execution-report.md) and [authorised web release](web-release-20261217/README.md).37/37final focused checks pass; prior results below retain their original input/scope. Two SDK-compatible native appearance dependencies and the exact seven-file follow-up are recorded separately. No new mobile build after the user's web-only release instruction.

# Executed verification

| Check | Actual result | Evidence |
|---|---|---|
| Baseline web typecheck/build and native typecheck | PASS | baseline-web-types.txt,baseline-web-build.txt,baseline-native-types.txt |
| Final exact frozen-source production web build (`npm run build`) | PASS,exit0; earlier cache warnings retained separately | web-build-focus-final.txt,frozen-final-source.json |
| Final `npm run typecheck` and `npm run typecheck --prefix apps/mobile` | PASS,exit0 | web-types-reviewed-final.txt,native-types-reviewed-final.txt |
| Final focused source/token/layout/contrast/native text suite |25/25 PASS | final-source-focused.txt,focused-executed.json |
| Canonical contrast checker (`node --import tsx scripts/check-colour-contrast.ts`) |88/88 PASS | contrast.json |
| Settled browser observations |280/280 defined observations PASS | browser-executed.json,browser/ |
| Saved browser screenshots |490 actual images; coverage limits retained |490=154 route baselines+142 route afters+168 responsive+2 state+16 initial baselines+8 final focus captures |
| iOS/Android Hermes exports from reviewed native source | PASS | native-context-final-export.txt,native-baseline-frozen.txt |
| Baseline iOS `expo prebuild --platform ios --no-install` | PASS | native-baseline-prebuild.txt |
| Native binary/CocoaPods/Hermes setup | BLOCKED:ENOSPC | native-baseline-pods-blocked.txt |
| Complete final regression sweep | **PASS — 1745/1745 tests,0failures/skips/cancellations.** | full-tests-complete-final.txt |

The full command uses installed supported Node22.23.1 and the existing repository test script:

```sh
PATH=/opt/homebrew/opt/node@22/bin:$PATH EASYGAS_ENABLE_LOCAL_PG_TESTS=yes EASYGAS_TEST_POSTGRES_URL=postgresql://REDACTED@127.0.0.1:17899/easygas_test_colours EASYGAS_BACKGROUND_JOBS=false npm test -- --test-reporter=tap
```

This is the task-owned loopback-only disposable PostgreSQL17 cluster, not hosted data. Before the final invocation, all64+4 source hashes matched, the database passed `pg_isready` and `SELECT1`, and competing preview/build processes were stopped. The schema, role/ownership, concurrent mutation and preserved business assertions run unchanged.

The exact frozen source was checked against source-changes.json before final build/types. Web build used an empty local DATABASE_URL and no hosted secrets. Native exports used `EAS_BUILD_PROFILE=local-demo EXPO_PUBLIC_API_URL=http://127.0.0.1:3184 npx expo export --platform all --max-workers2 --output-dir /tmp/easygas-colours/native-context-final` (actual CLI separates `--max-workers 2`). Final web-only CSS corrections do not alter native bundle inputs. No signed distribution or app-store/TestFlight release occurred.

Initial failures are retained: dark action-primary text contrast on a secondary surface was4.456; semantic link usage fixed it while preserving the primitive. Legacy source-test guards/expected hashes were continued through an exact new seal. Three old palette-regex checks and one native test renderer module failed in the full Node22 run (1,736passes/4failures); the repaired16-case subset passes without reducing thresholds or text safety checks. The clean sweep above verifies the combined final result. Earlier attempts with a wrong disposable database prefix, disk exhaustion, a PostgreSQL disk-related shutdown, incomplete summaries and unsupported native StatusBar props remain recorded; no failed invocation is counted as PASS.

A broad historical-doc restoration command was rejected by automatic review. It was replaced by an accepted exact12-file list with reviewed generator sites and retained generated-byte hashes. An earlier source-witness proposal was also rejected and replaced by a narrower continuation preserving the original acceptance/witness tail. No rejected unsafe action was executed. Two earlier automatic-review timeouts affected a temporary focus patch note; no application write occurred in those attempts. The concrete final focus correction was applied only through the managed approval path. Source hashes are checked after interrupted tests; unrelated root-workspace work is untouched.

No lint script exists in package.json. Generated-output parity, contrast, raw-colour inventory and source/contract checks are used; no invented lint result. Rendered contrast handles CSS `color(srgb...)`, excludes closed details/hidden content, records actual theme, and measures settled final role/admin screenshots. Earlier unnormalised/transition observations remain retained separately and are not counted in the280-case report.

**NOT RUN:** signed/physical iOS and Android acceptance, final native simulator palette, VoiceOver/TalkBack, native large text/keyboard/reduced motion/system bars, live OS appearance changes, every route×role×state×width combination and remaining recovery/token/checkout/overlay visuals. Native preference functions/OS subscriptions are preserved; actual restart/cold-start acceptance is not inferred from export or source tests. Original production NO-GO and all other holds remain.

## Exact verification inputs

The complete 1,745-test regression sweep passed on the sealed native-corrected input in evidence/full-sweep-source-manifest.json. Two subsequent web-only outline-colour rules repair focus contrast on forest sidebars/footer and primary navigation. They preserve dimensions, handlers and all native/backend inputs. The final source receives a separate 25-case source/token/layout/component suite, 88-pair contrast check, generated-token parity, traceability checks and refreshed production web build; the entire business sweep was not repeated for these two colour-only rules. See evidence/full-sweep-input.json, focus-context-review.json and evidence/frozen-final-source.json. Native exports retain their original exact source-manifest hash in evidence/native-final-artifacts.json; only web CSS changed afterwards. Saved browser observations are retained against the pre-focus input and are not a new rendered focus-state run.

Final focus follow-up: four healthy keyboard cases pass in Chrome (public navigation/footer × light/dark), with actual focus-visible outlines, adjacent surfaces and 3:1 contrast measured in evidence/focus-executed.json. Eight final screenshots retain both the initial error-state shell and healthy synthetic fixture. The production preview correctly refused the disposable non-TLS database; the unchanged existing development script rendered the healthy fixture. Turbopack could not follow the frozen dependency symlinks, so the existing supported webpack flag was used without source/configuration changes. Chrome Grammarly added body attributes and produced a hydration warning naming data-new-gr-c-s-check-loaded/data-gr-ext-installed/data-gr-aaa-loaded. No application theme-hydration pass is inferred from that extension-contaminated run; COL16-06 stays partial. Earlier 280 browser observations retain their original input binding; new focus evidence binds to the final manifest.

Final source/traceability/evidence-guard follow-up: **7/7 PASS**, zero failures/skips/cancellations (evidence/final-traceability-source-checks.txt). Final raw inventory:533 files,362 literals=339 canonical/generated+23 documented protected artwork/loader/document exceptions. Final branch:`codex/global-colours-20261216`; all task-owned QA services stopped. No push or deployment.

Staged source/tooling/tests/documentation whitespace checks pass. Original execution logs retain their progress carriage returns and blank whitespace rather than changing retained evidence hashes; the exact raw-log exceptions and scoped command are in evidence/staged-diff-check.json.
