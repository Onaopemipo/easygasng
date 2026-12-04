# Table record detail modals

Rows open details with a click, Enter or Space. Existing primary record dialogs are reused. Other records show a read-only summary of authorised visible table fields. Orders and customers use existing exact-ID reads; names are linked only when the current workspace grants customer access. Selection boxes, links, action menus and form controls remain independent.

Scope: 37 retained HTML table sites plus the ARIA technician directory, including invoice previews and customer purchase history. Email presentation/print markup and native binary builds are outside the interactive web scope. No backend, schema, business permission, financial, verification or custody guard changed.

The shared primitive preserves native table semantics, excludes action/hidden/form content, maintains whitespace between visible fields, closes a removed/replaced row, and updates current displayed values. Related reads abort on close/change, reject mismatched IDs, clear data on failure and allow retry. Modal focus/scroll/escape behavior comes from the existing shared Modal.

Evidence: [requirements](../traceability/table-details-20261204-rtm.md), [surface coverage](surface-coverage.json), [source manifest](source-changes.json), [browser checks](evidence/browser-checks.json). All five bounded requirements and gates pass. All 38 compositions and shared interactions are covered; actual browser acceptance is representative across six workspaces, not an individually populated browser workflow for every table.

A follow-up [one-file source proof](portal-fix-source.json) records the DOM containment guard for portaled backdrop clicks. Browser checks cover direct order/customer dismissal and nested customer dismissal without reopening the originating row. The initial source manifest and superseded candidate evidence remain retained; the corrected deployment is now live.

The original phase deployed Ready version `dpl_2EjehZEgUEQwbV2kwwjNxBn4CHqb` to the [demo](https://easygas-client-demo.vercel.app). Its558 uploaded application files matched the reviewed runtime and full-CI-tested commit `0289f6f`; hosted exact order/customer reads and foreign/customer-directory denials passed. That version has since been superseded by the [live acceptance repair](../table-live-qa-20261204/README.md), which records the current deployment.

[Main CI run 47283324847](https://github.com/Onaopemipo/easygasng/actions/runs/47283324847) passed **1,724/1,724 tests**, with zero failures, cancellations or skips, plus production build, web/native type checks, three native dependency tests and zero-vulnerability dependency audits. Mobile export was skipped and no native binary was built. [Raw artifacts and summary](evidence/ci-summary.json) retain the earlier local failures, timeout and superseded runs; those earlier runs are not counted as passing. The harness fixes keep every existing assertion. Existing production NO-GO and broader holds remain unchanged.

The subsequent [actual live desktop/mobile acceptance](../table-live-qa-20261204/README.md) adds three stable requirements, retains all38 source sites and fixes a shared compact-modal header defect. Current continuation coverage and release status are recorded there; the original five-requirement closure above is historical.
