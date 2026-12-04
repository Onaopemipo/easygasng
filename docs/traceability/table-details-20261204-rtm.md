# Clickable table details — 4 December 2026

All 38 web table surfaces are implemented (37 native HTML tables plus the ARIA technician directory). Five requirements and five acceptance gates remain in the denominator. Four interaction/security gates are verified by executed tests and browser checks; release verification is pending. A bounded one-file portal dismissal fix is registered without changing the original source manifest. Existing production NO-GO remains.

| Requirement | Implementation | Data/security | Evidence | Status / outstanding |
|---|---|---|---|---|
| TBL04-01 | Shared RecordTable in all 37 HTML sites; explicit technician row keyboard/click handlers | Existing scoped rendered values, action/form/hidden content excluded | Inventory, activation, extraction and lifecycle tests; surface register | Verified; release gate tracked separately |
| TBL04-02 | Canonical order/customer dialogs; directory and existing detail dialogs reused | Exact-ID authorised GETs; customer links respect workspace access | Order/customer, foreign-ID, permission, late-read tests; dashboard/directory browser checks | Verified; release gate tracked separately |
| TBL04-03 | Row activation ignores controls, menus, selection, modifiers and text selection | Existing protected mutations/backend untouched | Activation and compatibility tests; checkbox/browser acceptance | Verified; release gate tracked separately |
| TBL04-04 | Shared modal stack/focus and responsive styles; cancellation/retry and stale identity guards | No codes, hashes, hidden inputs or raw HTML cloned | Lifecycle/error/late/security tests; mobile/desktop/dark browser checks | Verified; release gate tracked separately |
| TBL04-05 | Full source inventory and exact source transition; release verification | Historical evidence preserved, UI-only change manifest | Source tamper tests/build and linked evidence | Full regression, CI and deployment pending |

See [machine matrix](table-details-20261204-rtm.json), [all 38 surfaces](../table-details-20261204/surface-coverage.json) and [browser evidence](../table-details-20261204/evidence/browser-checks.json). Browser checks are representative; structural and shared behavior tests cover every registered surface. No native binary, schema, provider activation, production operation or import scope changed.
