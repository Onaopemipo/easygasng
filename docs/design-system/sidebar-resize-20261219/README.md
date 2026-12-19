# Sidebar resize repair —19December2026

Fixed, pushed and deployed the bounded shared staff sidebar repair to the [existing synthetic demo](https://easygas-client-demo.vercel.app). The previous live defect was reproduced: collapsing desktop at1280px then opening the drawer at390px left it76px wide and hid the wordmark. The repaired drawer is300px at390px, with its178px wordmark visible; at320px it is272px under the existing viewport gutter limit. Returning to desktop restores the saved76px compact preference; expanded desktop remains300px.

The shipping change is three lines in `apps/web/app/aurora.css`: an override inside the existing900px media query. All earlier declaration bytes, motion, handlers, original logo artwork, permissions,347 business/backend/database pins and native files remain unchanged. Operator/test source continuations preserve all seven historical manifests and fail-closed source checks.

Executed evidence:

- 23/23 focused tests;7/7 exact-source/tamper checks, including restored-time edits and atomic replacement.
- 25/25 local browser checks:17 layouts and8 interactions.
- 26/26 deployed browser checks:18 layouts and8 interactions. Light/Dark,320/390/768/900/901/1280/1440px,compact/expanded desktop,reload persistence,keyboard opening,focus wrapping,Escape,visible-backdrop closure,breakpoint closure,scrolling and actual Orders navigation pass.
- [Full CI50457002409](https://github.com/Onaopemipo/easygasng/actions/runs/50457002409):1,760/1,760 tests,zero failures/skips,all17 jobs including web build/types/audits and native compatibility. Mobile export skipped.
- Baseline,candidate and stable hosted checks each5/5;570 uploaded web source files match green committed source2937a47e.
- Six verifier-owned sessions revoked and independently confirmed invalid; references cleared. Browser QA signed out,Light/expanded preferences restored,viewport reset and own live tab closed. Local preview/database stopped and generated type import restored.

One local backdrop selector probe clicked its centre beneath the open sidebar and selected Products. That harness target error is retained and excluded from acceptance; the actual visible right-side backdrop closure/focus retest passes. Existing motion declarations are byte-preserved; no new OS reduced-motion execution is claimed. Captures are hashed in the evidence; original screenshots and credentials remain private.

The source commit is `2937a47e48e9317fdc98793b4723bf83b1ba7ff9`. Stable deployment is READY `dpl_7qEF8vnWFUPmdd7h99jKNFghfwL1`, promoted only after full CI success. Previous READY `dpl_BHLbdCVZJEpMhWQ2J3u9VGgvP58V` is retained as rollback. Final documentation-only handoff preserves the570 source hashes from that green deployment.

[Sidebar traceability](../../traceability/sidebar-resize-20261219-rtm.md):3/3 bounded requirements/gates verified,0excluded. [WLOGO traceability](../../traceability/web-transparent-logo-rtm.md):3/3 verified,including the resolved resize defect. [COL16 traceability](../../traceability/global-colours-20261216-rtm.md) retains all25 requirements/gates:18verified,7partial,0excluded. Separate390px dashboard overflow,native maximum-text clipping,remaining native/role/state/accessibility coverage,pre-paint instrumentation and deferred spoken VoiceOver remain open. These checks cover shared sidebar browser layouts,not physical-device/native/whole-app acceptance. Operational production NO-GO and unrelated holds remain.

No new mobile app was built,exported or installed. SmartInvoice and unrelated work were untouched.
