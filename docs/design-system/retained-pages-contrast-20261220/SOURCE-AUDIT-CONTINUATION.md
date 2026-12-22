# Approved exact-hash source-audit continuation

The user explicitly approved this continuation: “Proceed with the exact-hash source-audit update, preserve all tamper checks, finish CI and deploy to Vercel. Don’t build a new mobile app.” The earlier automatic rejection remains historical evidence; this approval authorises the bounded implementation below.

The application change under review is bound to `source-snapshot.json`, against predecessor `14f2c4fd36ff100dd665bb289f53d68381989a64`. The exact web diff is available on the current `codex/retained-pages-contrast-20261220` branch. The snapshot includes the removed full-screen loading boundary, read-view state/store, explicit public/private scopes, original API transport observer, authorised-page integrations, and semantic interaction colours. Native application code, backend, database, canonical palettes, original analytics and original historical sealed manifests are unchanged; see `preservation.json`.

The approved scope is narrowly to add an exact-hash continuation for this phase and connect the historical proof chain to it. It must:

1. Bind each listed predecessor to its committed bytes and each replacement/addition/deletion to its exact reviewed bytes. No wildcard source acceptance, new unknown-hash fallback, exclusion, timeout increase or skipped assertion.
2. Preserve every earlier sealed manifest and its predecessor checks. Keep unknown history, forged manifest, altered source, same-size edits/restored mtime, atomic replacement and asynchronous closing-boundary rejection tests.
3. Bridge the current sidebar-interaction/public-chrome/home-polish/current-source operators to the new leaf; update only historical expectations necessary to resolve the approved exact new hashes. Keep the existing historical preservation assertions as historical evidence, and validate the new continuation separately.
4. Use one-resolution proof reuse with closing file-identity checks if needed for CI runtime; no process-lifetime proof acceptance.
5. Run all affected negative guard tests and the full unchanged release-validation workflow, including the existing native checks with mobile export disabled, before any live promotion.

Initial affected proof entry points:

- `scripts/lib/reviewed-sidebar-interaction-20261220-source.mjs`
- `scripts/lib/reviewed-public-chrome-20261219-source.mjs`
- `scripts/lib/reviewed-home-polish-20261219-source.mjs`
- `scripts/lib/reviewed-current-source.mjs`
- `tests/sidebar-menu-contrast.test.ts`
- `tests/public-chrome.test.ts`
- a new phase-specific sealed source manifest/reviewer and negative tests.

Other historical bridges, if necessary, must follow those same exact-hash and negative-test constraints. No bypass is authorised by this document. Before approval, the unchanged checks failed: `NAV20-GUARD`, `PFC19-PRESERVE`, and `LOAD-SOURCE`; see `evidence/guard-blockers.txt`. The approved continuation is implemented and passes its targeted tamper checks. At that checkpoint, full CI and hosted acceptance were still pending before stable promotion. Final acceptance is recorded below.

## Required CI tooling continuation

The current registry audit exposed GHSA-rwwr-mcmf-whxp. The bounded CI fix pins plist 5.0.1 in native tooling only: one override and one lock entry. SDK versions, all other dependency entries/platform/integrity metadata, native application source/binaries and audit thresholds are preserved. `RC20-PLIST` checks that complete boundary and real XML/xcode APIs in the plain Node invocation used by Expo, under both Node/tsx suite entry points. No mobile app build/export is authorised. Historical protected-file comparisons verify their exact committed predecessors and the independently sealed current metadata; they do not ignore arbitrary changes. The final continuation seals 67 source/operator/test/evidence entries, with reviewer bytes additionally anchored to the checked-out commit.

The exact approved removal is now handled in the historical PBR21 artifact comparison without reading a missing file. Unknown missing paths remain errors. The original 436 committed-upload assertions remain. Repeated leaf proofs reuse only module-private Symbol keys inside one active resolution, with closing identities; incoming historical hashes are still validated on every call. CI run 234 validates source `1bb45281c0c17e2702895cdc82c9d749098f6e75`; all prior failed/superseded runs receive no acceptance credit.

## Final executed acceptance

[CI 234](https://github.com/Onaopemipo/easygasng/actions/runs/50932020213) passes all 17 jobs and all 1,788 web tests with zero failures, skips or cancellations. Four native dependency checks pass; Expo export is skipped. The complete original 436-file PBR21 proof and every tamper case pass. All 579 actual candidate upload hashes match committed web inputs. Candidate and stable hosted checks each pass 4/4. The exact candidate is promoted and READY at the original client-demo URL; 12 actual live customer/owner/public desktop/390px Light/Dark cases pass with no console errors or business writes, and QA sessions are signed out. The seven earlier COL16 partial requirements and all original operational production NO-GO decisions remain unchanged. See [release evidence](release/) and [traceability](../../traceability/retained-pages-contrast-20261220-rtm.json). No mobile app build, export or installation occurred.
