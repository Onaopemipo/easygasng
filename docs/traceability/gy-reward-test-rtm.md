# GY reward credit and customer app acceptance

[Machine matrix](gy-reward-test-rtm.json). Completed against the existing demo with the user's explicit alternate-customer scope change.

| Requirement | Actual evidence | Status |
|---|---|---|
| GYR-01 | GY in Lagos received one100-point Admin award; balance0→100without initial branch setup or approvals | Verified complete |
| GYR-02 | GY one audit and same-key replay; no duplicate, other rewards/approvals/settings/finance unchanged at that test. Alternate award also has one entry/audit and idempotent replay | Verified complete |
| GYR-03 | User substituted a saved demo customer because GY password was unavailable. Exact demo customer authenticated via own me/rewards.summary. Native iOS showed0before and100after Refresh rewards, plus Points adjustment · +100points | Verified complete for amended target |

The original GY customer-app criterion is retained in the JSON change log and originalCriterion field; it is **not** claimed verified. GY's100-point backend award remains. The alternate customer is Demo QA10Nov customer, public reference EGC-220192AEC484443DA911B3640A49619B, with a separate100-point QA award. Both awards are labelled demo tests, not purchases.

[GY backend/audit](../gy-reward-test/evidence/admin-addition.json) · [Alternate own-account API](../gy-reward-test/evidence/demo-customer-api.json) · [Native acceptance](../gy-reward-test/evidence/customer-app.json) · [Balance screenshot](../gy-reward-test/evidence/customer-after.jpg) · [History screenshot](../gy-reward-test/evidence/customer-history.jpg).

Coverage:3/3 amended requirements,2/2 critical backend requirements and3/3 gates verified. No exclusions. No code defect found in this journey; existing Refresh rewards works. Temporary API sessions logged out; QA app remains open as the demo customer. No new mobile build or deployment, programme activation, wallet credit, or change to previous production NO-GO/provider/physical/native/import/retain-all holds. No remaining work within this amended test scope.
