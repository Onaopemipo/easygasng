# Table record detail modals

Rows open details with a click, Enter or Space. Existing primary record dialogs are reused. Other records show a read-only summary of authorised visible table fields. Orders and customers use existing exact-ID reads; names are linked only when the current workspace grants customer access. Selection boxes, links, action menus and form controls remain independent.

Scope: 37 retained HTML table sites plus the ARIA technician directory, including invoice previews and customer purchase history. Email presentation/print markup and native binary builds are outside the interactive web scope. No backend, schema, business permission, financial, verification or custody guard changed.

The shared primitive preserves native table semantics, excludes action/hidden/form content, maintains whitespace between visible fields, closes a removed/replaced row, and updates current displayed values. Related reads abort on close/change, reject mismatched IDs, clear data on failure and allow retry. Modal focus/scroll/escape behavior comes from the existing shared Modal.

Evidence: [requirements](../traceability/table-details-20261204-rtm.md), [surface coverage](surface-coverage.json), [source manifest](source-changes.json), [browser checks](evidence/browser-checks.json). Targeted checks and build pass; full regression/CI/deployment are pending.

A follow-up [one-file source proof](portal-fix-source.json) records the DOM containment guard for portaled backdrop clicks. Browser checks cover direct order/customer dismissal and nested customer dismissal without reopening the originating row. The initial source manifest and candidate evidence remain retained; that candidate is superseded pending a fresh deployment of this fix.
