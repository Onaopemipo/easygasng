# Fleet form password verification recovery

**4/4 bounded requirements and gates verified;0excluded.** Existing production NO-GO and broader native/provider/physical/import/retain-all holds remain unchanged.

| ID | Requirement | Result | Evidence |
| --- | --- | --- | --- |
| FVERIFY-01 | Vehicle registration offers current-password verification before submitting | VERIFIED_COMPLETE | Owner registration displays a required masked Current password field up front and one Verify and register vehicle action. Actual desktop and390px phone form verified, including keyboard access and successful normal registration. |
| FVERIFY-02 | Other OperationForm sensitive rejections provide inline recovery without losing fields or replay key | VERIFIED_COMPLETE | Actual shared component tests exercise expired verification, incorrect password, mounted draft fields, original operation key, mapped payload and repeated submits. Hosted incorrect-password test preserved vehicle entries and cleared only password; normal retry saved one QA record.19direct forms and delegated manifest forms use the shared recovery; no claim that every separate operational workflow was retested. |
| FVERIFY-03 | Owner, branch, recent-verification and idempotency controls remain enforced | VERIFIED_COMPLETE | Server code/flags unchanged: unverified and expired owner, verified nonowner, invalid active branch and idempotency controls tested. Hosted unverified owner/dispatcher/restricted driver403 and anonymous401 remain. One labelled QA vehicle created with suitability false;22original orders, inventory, ledger, existing vehicles and trips unchanged. |
| FVERIFY-04 | Deploy exact source, verify desktop/phone and update current manual and evidence | VERIFIED_COMPLETE | Final exact439-file source deployed to existing client demo;3candidate/3stable grouped checks, actual desktop/phone UI and full sourceCI passed. Current illustrated manual/traceability updated. Own browser and3API sessions signed out/revoked401; native artifacts unchanged; historical production/native/provider/physical/import/retain-all holds preserved. |

[Full source/security/test mapping](fleet-verification-rtm.json) · [Release report](../fleet-verification/README.md) · [Current manual](../user-manual/driver-assignment.md#verify-your-password-when-registering-a-vehicle).

One labelled synthetic QA vehicle created, suitability false. Existing22orders, inventory, ledger, vehicles and trips preserved. This is verification of the shared recovery component and the vehicle registration flow, not a blanket acceptance of every operational form.

22November whole-web continuation: [sensitive-action verification matrix](sensitive-action-verification-rtm.md) adds common POST/GET recovery, session binding and keyboard fixes. Its6bounded gates pass; these4original fleet requirements/gates/coverage remain unchanged.

## Approved password-policy scope revision — 3 December 2026

User-approved scope revision on 3 December 2026: password confirmation is now risk based. Routine vehicle metadata, reversible status, eligible dispatch, reconciled trips and other routine changes no longer require step-up. Safety/capacity, financial/access/privacy changes and discrepancy overrides retain confirmation. PWA03-01–05 and docs/password-confirmation-20261203/decisions.json map all original sites to implementation and executed evidence. Stable IDs, historical evidence, denominators and unrelated NO-GO/acceptance holds remain unchanged.

[Current risk-based matrix](password-confirmation-20261203-rtm.md). Historical rows above describe the original phase; this revision controls the current password policy.
