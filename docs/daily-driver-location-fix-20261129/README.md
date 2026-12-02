# Daily driver location repair — 29 November 2026

Bounded implementation, iOS simulator foreground acceptance and existing-demo backend release completed. Existing GPS-R01..04 and LRT-002/G02 remain in coverage. Scope: explicit consent for current daily trip, recording across driver screens, native preview resolution and iOS-to-office observation acceptance. No automatic consent, fabricated position or blanket physical/background acceptance.

The driver can enable location on the trip opened by the office. The server requires the current driver, branch, explicit consent, trip version and stable operation key; it records one audited change. The phone asks for location access and keeps recording mounted across Today, Deliveries, Work and order pages. The ordinary daily flow has no second trip or meter setup.

Metro resolves shared React hooks using the native app's dependencies. Expo Go supports honest foreground recording; supported native builds can use consented background tasks. Foreground and background points share the encrypted queue and original observation time. The lease contains no API token. Withdrawal, logout, trip closure/authority checks and expiry retain their stop controls.

Actual iOS26.5/Expo Go acceptance passed through the normal App entry and sign-in. A simulator GPS point 6.4501, 3.4001 reached the office; after switching to Deliveries, a second point 6.4506, 3.4006 was automatically captured/uploaded with 5m accuracy. The office Trip details visibly showed the second point, original/received time and two-point history. Its Fleet Refresh control was used; the main Dispatch view separately auto-refreshes. Stop sharing then rejected further movement (event count stayed 2), cleared the current office map and both sessions signed out. No real/hosted location was collected or fabricated.

Physical/signed-installed background, locked-screen, battery, airplane-mode and real travel acceptance remain in GPS-R01/R04 and LRT-002. The existing TestFlight binary is not changed by an Expo/web update. This phase does not claim full production or physical tracking acceptance.

The demo backend is Ready on source `aaf4d19`; all 531 uploaded source hashes match the archive. Candidate and stable each pass five authentication/consent/scope checks without hosted location or business writes. No migration was needed. The native source is available in the normal Expo Go preview; the existing TestFlight build7 is unchanged.

The retained regression suite passes **1471/1471**, zero failures/skips; the isolated source-tamper case and bootstrap-gate renderer case pass separately. Focused security/native/PostgreSQL checks pass23/23, web/native types, web build and iOS Hermes export pass. Four initial regression failures were fixed without deleting tests: three explicit source-scope continuations and one preserved legacy wiring assertion affected by formatting. Full failed and passing logs are retained.

Evidence: [matrix](../traceability/daily-driver-location-fix-20261129-rtm.md), [iOS/office observations](ios-office-acceptance.json), [release](release.json), [regressions](full-suite-final.txt), [source controls](source-controls.txt), [remote hashes](remote-source-proof.json), [candidate](candidate-hosted.json) and [stable](stable-hosted.json).

Cleanup: both QA sessions signed out, simulator position cleared, isolated local fixture stopped, normal port8086 preview restored to the stable demo API. The seven application changes match the reviewed source; guarded workspace integration preserves unrelated work and the root Git index.

Guarded main-workspace integration passed4/4 selected source/lifecycle/matrix checks plus web/native type checks. All65 phase files match the reviewed worktree, all7974 original inputs outside phase scope are preserved, and the root branch/index are unchanged. See [preservation](workspace-preservation.json) and [integration checks](workspace-integration-tests.txt). Raw failing-suite logs retain original whitespace; source and documentation diffs pass whitespace checks.
