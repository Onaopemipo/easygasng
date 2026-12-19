# Dashboard and homepage polish

The [working EasyGas demo](https://easygas-client-demo.vercel.app) now includes the requested corrections:

- Dashboard grid sizing fits long branch labels without a page scrollbar or hidden controls. The original 423px document at a 390px viewport is repaired.
- Products shuffle visually and rotate to a random different page every six seconds while visible. Desktop shows four cards, tablets two, narrow phones one. The horizontal scrollbar is hidden while native touch/keyboard scrolling, manual arrows and pause/play remain available. Focus, hover, reduced motion, hidden tabs and offscreen content stop automatic rotation.
- Both banner heading lines use white on the approved forest background: **12.34:1 contrast**. Existing copy and account action remain.
- Footer links, contacts, hours and brand content remain intact in balanced responsive groups. The mobile contact section is visible; policy/portal links clear fixed navigation and non-home demo notices.

Executed evidence:

- 31 initial focused tests, eight diagnostic compatibility checks, 14 final scoped/diagnostic verification checks, five historical proof tests and three final traceability checks passed; final CI web build/types passed.
- 52 local browser cases passed across 320/375/390/430/479/480/768/900/901/1024/1280/1440px and Light/Dark where recorded. Long selected/all-branch scopes, actual automatic movement, pause/focus, rapid navigation and the original cart action were exercised. This is browser viewport testing, not physical-device certification.
- [CI 50498067732](https://github.com/Onaopemipo/easygasng/actions/runs/50498067732): **1770 tests passed**, zero failures/skips, all 17 jobs successful. Native compatibility passed; mobile export was skipped.
- All **573** remotely uploaded/current files match green source `020dd2175c53053c1f89412b46567b475836b53c`. Candidate and stable hosted checks each passed 5/5: roles, malformed-input denial, original working reads and unchanged canonical business-data hashes.
- 29 live browser checks passed, including the actual hosted long-label dashboard at 390px in both themes, responsive homepage, real random rotation, banner and complete unobscured footer. Six verifier-owned API sessions were revoked and independently confirmed invalid.

Only two existing shipping files changed (`commerce.css`, `site.tsx`); two web presentation helpers were added. Of 681 baseline application/configuration/artwork files, 679 retain exact hashes; the two existing web presentation files contain the approved changes. Authentication, authorisation, ordering/checkout handlers, backend/database, API contracts, routes, content, SEO/metadata/structured data, analytics, approved colours/original logos, environment/security configuration and native source remain preserved. Historical source-review manifests and failed/rejected observations remain retained. The final test-only async scopes retain both original resolver bodies exactly and validate all protected identities at entry/exit; same-size edits, restored timestamps, atomic replacement, concurrent resolution and forged source/manifests fail closed. The timed-out and superseded runs remain recorded. Application, native and workflow source did not change during these operator-only repairs.

Source: `020dd2175c53053c1f89412b46567b475836b53c`. Stable READY: `dpl_CZhBWyMtgSBqzqhi6rqgQBhLSYhv`. Rollback: `dpl_AUA2ussyeo8dwp3jbjn5Yjo2njrU`. Final handoff changes documentation/evidence only after green source.

[HP19 requirements](../../traceability/home-polish-20261219-rtm.md): six verified, zero excluded. [Broader colour matrix](../../traceability/global-colours-20261216-rtm.md): all 25 retained, 18 verified and seven partial, zero excluded. The specific dashboard defect is closed; remaining native/device/maximum-text/assistive/state/provider acceptance and operational production **NO-GO** remain. Spoken VoiceOver stays deferred.

The unique local long-name branch was removed, cart cleared, owner/customer QA signed out, appearance/viewport restored, and task-owned local runtime/database stopped. Standalone local production correctly rejected a loopback database without verified TLS; its controls were not weakened. Configured hosted production was verified separately. No new mobile app was built, exported or installed. SmartInvoice and unrelated work were untouched.
