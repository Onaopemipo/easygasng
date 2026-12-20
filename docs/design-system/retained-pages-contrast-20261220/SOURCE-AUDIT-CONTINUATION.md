# Source-audit continuation awaiting approval

No historical source-audit script, source manifest or historical source assertion has been changed. Automatic approval review rejected that action because changing proof resolution can weaken repository integrity controls.

The application change under review is bound to `source-snapshot.json`, against predecessor `14f2c4fd36ff100dd665bb289f53d68381989a64`. The exact web diff is available on the current `codex/retained-pages-contrast-20261220` branch. The snapshot includes the removed full-screen loading boundary, read-view state/store, explicit public/private scopes, original API transport observer, authorised-page integrations, and semantic interaction colours. Native, backend, database, canonical palettes, original analytics and original historical guard files are unchanged; see `preservation.json`.

The proposed approval is narrowly to add an exact-hash continuation for this phase and connect the historical proof chain to it. It must:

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

Other historical bridges, if necessary, must follow those same exact-hash and negative-test constraints. No bypass is authorised by this document. The existing unchanged checks currently fail: `NAV20-GUARD`, `PFC19-PRESERVE`, and `LOAD-SOURCE`; see `evidence/guard-blockers.txt`. Full CI and deployment remain blocked until this continuation is explicitly approved, implemented and tested.
