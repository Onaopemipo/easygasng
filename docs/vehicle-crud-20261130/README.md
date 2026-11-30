# Vehicle management — 30 November 2026

Bounded scope: create, read, edit, recoverably delete and restore vehicles. Admin has default management authority; branch managers/finance require an explicit `vehicles.manage` grant through Staff Management. Drivers and customers gain no management authority. /admin/vehicles opens the vehicle list directly; existing Fleet & history also has the same row controls.

Deletion sets the existing active flag false, keeps the row and all linked trip/gas/product/audit history, and can be reversed using Edit → Active vehicle. Branch identity is immutable. Open trips/delivery days and unreconciled gas/product custody block all edits/deletion. Recent verification, exact operation identities and locked edit revisions prevent duplicate or stale changes. No schema, environment or native binary change is required.

The initial broad run identified 14 current-source, route-inventory, error-code and fleet-query-budget failures. The reviewed continuation, route/guard inventories and batched edit metadata repair those findings; original historical seals and all guard identities remain intact. Final broad/deployed verification is in progress; see the [matrix](../traceability/vehicle-crud-20261130-rtm.md).

Existing production NO-GO, hosting/providers, physical/signed/offline acceptance, import and retain-all holds remain unchanged.
