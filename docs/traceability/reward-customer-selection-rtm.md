# Reward customer selection and branch assignment

All **4/4** bounded requirements implemented and verified; **3/3** critical requirements, **4/4** gates, **2/2** routes mapped. No excluded requirements. Production NO-GO and prior provider/physical/native/import/retain-all gates remain unchanged.

| ID | Approved requirement | Status | Evidence |
|---|---|---|---|
| RSEL-01 | Search active customers by name or public customer ID and explicitly select the intended account | VERIFIED_COMPLETE | [Executed verification](../reward-customer-selection/evidence/) |
| RSEL-02 | Choose an active branch in the same adjustment flow; assign an unassigned customer atomically with approved points | VERIFIED_COMPLETE | [Executed verification](../reward-customer-selection/evidence/) |
| RSEL-03 | Preserve governed approvals, role/branch scoping, concurrency and exactly-once ledger controls | VERIFIED_COMPLETE | [Executed verification](../reward-customer-selection/evidence/) |
| RSEL-04 | Verify the complete form and backend journey, document the flow and publish the bounded demo change | VERIFIED_COMPLETE | [Executed verification](../reward-customer-selection/evidence/) |

Demo release: `dpl_EVSPwu24SrTF5qKMvV9LudVHANis`; all 486 remote source hashes match, 475 files unchanged. Final 57-case focused regression: 57 passed, 0 failed, 0 skipped. Types/build, four candidate and four stable API groups, six published browser checks and visual inspection pass.

[Machine-readable mappings and acceptance gates](reward-customer-selection-rtm.json) · [Implementation report](../reward-customer-selection/README.md) · [User guide](../user-manual/customer-reward-points.md)

Initial branch assignment is in scope. Transferring an already assigned customer between branches is explicitly outside this points-correction flow; it never silently overwrites existing ownership. No GY branch or points mutation occurred during hosted checks.

Existing production NO-GO and unrelated work remain preserved.

Approved successor: [RADD-01–04](admin-reward-points-rtm.md) removes colleague approvals for positive Admin additions. This matrix retains the historical selection/branch and legacy approval evidence; the new Admin default is direct confirmation with an audit trail.
