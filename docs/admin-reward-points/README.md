# Direct Admin reward points

The approved exception removes colleague approvals for **positive Admin additions**. It uses an explicit `rewards.add` operation and leaves the shared setting/approval policy unchanged for Finance requests, reversals and already saved requests. Admin searches by customer name/public ID, checks or assigns the missing branch, reviews and confirms **Add points**. The existing Admin identity is the canonical Owner role.

## Implementation and controls

The new API requires active Owner identity, the protected settings privilege, current password verification, explicit operation UUID and positive whole points within the existing one-million-point bound. It reuses canonical public customer identity, active customer/commercial and active branch checks, and locks the customer before changing branch/balance. It never changes an established customer branch.

The existing actor/action/payload-bound business operation result makes retries return the original saved entry. A changed payload/actor/operation conflicts, and revoked privileges are rechecked before replay. Failed ledger/audit writes roll back initial branch assignment, points and the operation result together. Unconfirmed client results are recovered by the same operation key; while unknown, editing/closing is blocked and the retry keeps the original request.

The points entry and detail use the existing immutable reward ledger. Audit History now renders a readable **Reward points added** entry with customer, actor, branch, amount, before/after balance, reason/evidence/reference and timestamp. The customer sees the same existing rewards balance; no wallet money or global setting version is changed and no approval notification/request is created.

## Executed verification

Five backend tests cover immediate customer/initial-branch credit, customer balance and audit, no approval/settings/wallet mutation, duplicate/changed/foreign-key replay, revoked privilege, unauthorised roles, verification, invalid points/customer/branch, rollback and concurrent requests. Two form tests connect the real React form to canonical dispatch and test both committed and unknown lost-response recovery. The retained Finance/legacy approval regressions remain applicable.

The actual isolated browser journey adds 100 points, assigns the initial branch, deliberately drops the first HTTP response after server commit, recovers the original result, checks customer balance/no wallet or approval change and opens the readable audit entry. Desktop/mobile images were inspected. The narrow settings action layout was repaired before final acceptance.

Final bounded source publication, hosted checks and their counts are recorded in the [matrix](../traceability/admin-reward-points-rtm.md) and [evidence](evidence/). See the [Admin guide](../user-manual/admin-reward-points.md).

## Release and rollback

Published on the [existing demo](https://easygas-client-demo.vercel.app/admin/settings) as `dpl_Coy1nPuwgY6Zt9xADSu8AZGQYqsE`. All487uploaded source hashes match. Final64focused regression,2audit-pagination and4current/predecessor traceability-release validation cases pass; published customer-selection/direct-review checks and hosted role/input/preservation checks pass.

The release starts from the previous exact 486-file published demo source. Twelve reviewed paths change: eleven existing files plus one new API module. No migration, environment change, native binary or unrelated authentication work is included. Hosted verification never credits GY or changes that customer's branch; full mutation checks use the disposable local fixture only. All verifier sessions are revoked.

The previous demo is `dpl_EVSPwu24SrTF5qKMvV9LudVHANis`. Re-promoting it removes the direct-add UI/API while preserving append-only points and audit records already saved. Before retrying an uncertain addition, recover its result on the current release. Never roll back by deleting ledger entries or audit history. Existing old approval requests are not automatically reinterpreted as direct additions.

Previous production NO-GO, test-only payment/provider, physical, signed-native, import and retain-all decisions remain unchanged.
