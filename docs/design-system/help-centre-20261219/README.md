# EasyGas Help centre redesign

[Live Help page](https://easygas-client-demo.vercel.app/help) · [Contact](https://easygas-client-demo.vercel.app/contact) · [Requirements](../../traceability/help-centre-20261219-rtm.md)

The stretched empty sidebar is replaced by a compact forest-green support card, a prominent sign-in/request action, useful shortcuts and the business-configured operating hours. A compact page header, numbered native FAQ disclosures and a balanced contact panel complete the layout. All original FAQ answers, configured contact values and support-request functionality remain.

The new component is presentation only. The existing ContentPage owns its authenticated state, original Modal, contextual ActionForm, support.create contract, validation, submission and success handling. Existing routes and protected navigation are unchanged. Of 573 previous shipping files, 572 are byte-identical; the sole existing change is the bounded Help/contact return and import in site.tsx. Two scoped presentation files are added. Backend, database, authentication/authorisation, original artwork, approved palette, SEO, metadata, structured data, analytics, environment/security configuration and native source remain unchanged.

Verification:

- 32 final focused regression tests and three exact source/negative checks pass. Unknown source history, modified new CSS and forged manifests fail closed. Historical source manifests are retained; the historical auth presentation comparison accepts only the exact sealed Help function.
- 28 local browser cases cover 320/390/540/760/768/980/1024/1280/1440px where recorded, Light/Dark, native FAQ keyboard activation, required-field validation, actual disposable local support submission and persisted conversation, Escape/focus restoration and existing shortcut/auth routes. These are browser checks, not physical-device or spoken screen-reader certification.
- The initial dark CTA and on-brand keyboard focus contrast overrides were rejected, corrected and repeated. Forest-on-white CTA and both support-card gradient endpoints pass normal-text AA. Reduced-motion guards remain scoped to this page.
- Web production build/types pass. Full [CI 50520766952](https://github.com/Onaopemipo/easygasng/actions/runs/50520766952) passes 1773 tests, zero failures/skips, all 17 jobs. Mobile export was skipped.
- The prior CI hit its 60-minute limit in repeated retained-source verification; the incomplete run is retained. Each original artifact resolution uses the existing guarded scope. An opaque async leaf proof is reused only within that resolution, with incoming history checked on every call and file identities checked on closing boundaries. All original assertions and 1770 tests remain; three new adversarial history/mutation/isolation cases bring the full denominator to 1773. Three artifact-closure and seven SaaS authority/source checks pass locally.
- The Ready artifact was built from `21f1658d0ac71528d7013cf41467f09dfa6cfc90`. Its 575 shipping files are byte-identical to the CI-only continuation below; no new artifact was needed for the test-entry changes.
- All 575 uploaded/current files match source `b1b72ec92a1612328f93ca5ab9a5a50187177d4d`. Candidate/stable hosted APIs each pass 5/5, including role denials and unchanged canonical business-data hashes. 9 actual live browser checks pass. Six verification-owned sessions were revoked and independently confirmed invalid.

READY deployment: `dpl_BhH5htzvLQ5Q8Zw92GTkQujS14vL`. Rollback retained: `dpl_CZhBWyMtgSBqzqhi6rqgQBhLSYhv`. Final evidence handoff changes documentation only after green source.

The one disposable local support request was removed by exact ID; its audit trail was retained. QA customer signed out, theme/viewport restored, local preview stopped and the owned database restored stopped. No hosted business writes. No mobile app was built, exported or installed. SmartInvoice and unrelated work were untouched. All prior matrices, seven broader partial requirements and operational production **NO-GO** remain unchanged.
