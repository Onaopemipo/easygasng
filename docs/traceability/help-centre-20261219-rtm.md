# Help centre redesign traceability

Four bounded requirements and four acceptance gates verified; zero excluded. Both existing routes (/help and /contact) were exercised. All prior matrices and seven broader colour requirements remain unchanged.

[Machine matrix](help-centre-20261219-rtm.json) · [Release report](../design-system/help-centre-20261219/README.md)

| ID | Requirement | Status | Evidence/result |
|---|---|---|---|
| HLP19-01 | Modern help layout and useful support sidebar | VERIFIED_COMPLETE | Compact modern Help and Contact layouts with a non-stretched branded support card, clear request action, useful existing-route shortcuts and configured hours. |
| HLP19-02 | Preserve support and navigation functionality | VERIFIED_COMPLETE | Existing modal, required validation, support.create submission and account-linked follow-up were exercised with a disposable local customer request. Guest shortcuts retain authentication and return routes; original backend and forms unchanged. |
| HLP19-03 | Responsive and accessible presentation | VERIFIED_COMPLETE | Browser viewport checks cover 320–1440px, both themes, native FAQ keyboard controls, visible focus and labelled landmarks. Initial dark CTA override corrected and repeated; final forest-on-white CTA and support gradient endpoints pass AA. Scoped reduced-motion guard is source-verified; no spoken screen-reader or physical-device certification. |
| HLP19-04 | Executed verification and honest handoff | VERIFIED_COMPLETE | Production web build/types, exact source preservation, full CI, 575 exact uploaded files, candidate/stable hosted APIs, actual live Help layouts and cleanup all pass. No mobile build/export/install; all broader holds preserved. |
