# Account layout centring —1December2026

[Machine-readable matrix](account-centre-20261201-rtm.json) · [Report/evidence](../account-centre-20261201/README.md)

| ID | Requirement | Status |
|---|---|---|
| AC01-01 | Centre six account-entry cards in the usable viewport | Verified |
| AC01-02 | Centre page-level session loader, retry and redirect states | Verified |
| AC01-03 | Preserve small/short-window scrolling, keyboard access and auth behaviour | Verified |

3/3 implemented and verified;6/6routes verified;3/3gates passed;0excluded. Actual card geometry on all six live routes passes; local held desktop/mobile session loaders and retry states centre exactly.16local/8live browser cases,73focused regressions,5isolated source-tamper negatives,candidate/stable9anonymous checks each,14root checks,types/build and535remote source hashes pass.533uploaded files are unchanged; only auth.css and the existing main class selection differ. Root branch/index remain unchanged;8244original inputs accounted for,8240unchanged outsidephase.

Tall forms scroll from a safe top margin when they cannot fit. Existing artwork and auth handlers remain unchanged. Inline/button loaders retain context. No account/business/schema/environment/native changes. Earlier production NO-GO,provider/hosting,physical/signed/offline,import and retain-all holds remain unchanged.
