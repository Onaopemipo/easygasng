# Vehicle management — 30 November 2026

Bounded scope: create, read, edit, recoverably delete and restore vehicles. Admin has default management authority; branch managers/finance require an explicit `vehicles.manage` grant through Staff Management. Drivers and customers gain no management authority. /admin/vehicles opens the vehicle list directly; existing Fleet & history also has the same row controls.

Deletion sets the existing active flag false, keeps the row and all linked trip/gas/product/audit history, and can be reversed using Edit → Active vehicle. Branch identity is immutable. Open trips/delivery days and unreconciled gas/product custody block all edits/deletion. Recent verification, exact operation identities and locked edit revisions prevent duplicate or stale changes. No schema, environment or native binary change is required.

The initial broad run identified 14 current-source, route-inventory, error-code and fleet-query-budget failures. The reviewed continuation, route/guard inventories and batched edit metadata repair those findings; original historical seals and all guard identities remain intact. Final1497/1497 regression checks and4isolated source-tamper checks pass,0fail/0skip.34focused checks,web types/build,5local and5live browser cases pass. Candidate and stable each passed7hosted CRUD/security cases. All535uploaded files match reviewed runtime7ac31ae on Ready dpl_Gf7jne3RDGMDCDqm127WaAgMacEq. See the [matrix](../traceability/vehicle-crud-20261130-rtm.md).

Two clearly marked synthetic demo vehicles were created, edited, restored and left inactive. Every pre-existing vehicle was compared before/after and is unchanged. The empty temporary Vercel project created by an archive-tool mismatch was stopped, deleted and verified absent; the existing EasyGas project is the only promoted destination.

Root workspace integration passed19/19checks and web types. All8206original inputs were accounted for;8183outside this phase remain unchanged, and the original branch/index are unchanged. All4bounded requirements/gates are verified,0excluded. The root was not staged.

Use **Delivery & Services → Vehicles**, or the existing **Deliveries → Fleet & history → Fleet & trips → Vehicles** tab. Admins manage by default. To delegate, an Admin opens **Staff Management → Individual privileges → Manage vehicles**. Other staff retain branch-scoped read access. Delete makes the vehicle inactive; open Edit and select Active vehicle to restore. Branch is fixed to preserve historical relationships; changing a vehicle in use is blocked until the day/trip and remaining custody are reconciled.

Existing production NO-GO, hosting/providers, physical/signed/offline acceptance, import and retain-all holds remain unchanged.
