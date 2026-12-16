# Rollback and release decision

No push or deployment is part of this phase. The live demo remains on its earlier verified release, deployment `dpl_EMuYykgHLLtVXQPEfhBwbtE8PrDL`; this is historical context, not certification of the new source. Existing operational production decision remains **NO-GO**.

Baseline commit:`5087ae944ac7126519536590b33d7bf566fad9e6`. Exact existing-file before/after hashes and four additions are in source-changes.json. Review/revert only the isolated colour implementation commit and its directly related test/tooling/docs continuation. Do not reset the whole workspace or overwrite later work. Before rollback, compare current bytes with recorded after hashes and stop if a later edit exists. Keep original historical source manifests and failed evidence.

Remove generated/token additions only if no later consumer depends on them; restore the corresponding baseline imports/aliases/styles together. Re-run existing source contracts, web/native types and build/export checks. Rollback is source-only: never alter business data, schemas, sessions, payments/providers, finance, stock, custody or permissions.

Source implementation is present; the broader release gate stays **NO-GO**. All25 requirements remain in scope,16 bounded obligations are verified and9 visual/device/state gates are partial. See the RTM and test-results.md for current full-suite status. Separate deployment authorisation and resolution of applicable acceptance/production gates are required; no route-existence, export or screenshot-only release approval is implied.
