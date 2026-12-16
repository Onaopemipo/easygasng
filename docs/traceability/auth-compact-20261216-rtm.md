# Compact branded account access

[Machine-readable matrix](auth-compact-20261216-rtm.json). All **5/5 requirements and gates verified**, with zero exclusions.

| ID | Requirement | Status |
| --- | --- | --- |
| AUTHC17-01 | Compact EasyGas-branded split authentication layout based on the supplied third image | VERIFIED_COMPLETE |
| AUTHC17-02 | Instant login/create-account switching with canonical URLs, back/forward and safe return/referral context | VERIFIED_COMPLETE |
| AUTHC17-03 | Preserve real authentication handlers, validation, first-login password flow, roles, recovery and account links | VERIFIED_COMPLETE |
| AUTHC17-04 | Verify compact responsive, keyboard and dark behaviour; retain reduced-motion support | VERIFIED_COMPLETE |
| AUTHC17-05 | Push and deploy the actual application with executed CI/source/live evidence | VERIFIED_COMPLETE |

Implementation, authoritative sources, security controls, executed test IDs, evidence and remaining wider holds are mapped in the JSON matrix.

Evidence: [CI](../auth-compact-20261216/evidence/ci-final.json) (1,736/1,736, zero failures/skips), [18 local browser cases](../auth-compact-20261216/evidence/browser-acceptance.json), [12 live browser cases](../auth-compact-20261216/evidence/live-browser.json), [stable hosted checks](../auth-compact-20261216/evidence/stable-hosted.json) (5/5) and [559 exact uploaded-source matches](../auth-compact-20261216/evidence/deployed-source.json).

The supplied reference supersedes only the auth visual treatment of AURAPP-01. Existing operational production NO-GO, five retained legacy-table gaps and provider/native/physical/import/retention holds remain unchanged.
