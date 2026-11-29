# Daily driver location repair — 29 November 2026

Implementation and acceptance in progress. Existing GPS-R01..04 and LRT-002/G02 remain in coverage. Scope: explicit consent for current daily trip, recording across driver screens, native preview resolution and iOS-to-office observation acceptance. No automatic consent, fabricated position or blanket physical/background acceptance.

The driver can enable location on the trip opened by the office. The server requires the current driver, branch, explicit consent, trip version and stable operation key; it records one audited change. The phone asks for location access and keeps recording mounted across Today, Deliveries, Work and order pages. The ordinary daily flow has no second trip or meter setup.

Metro resolves shared React hooks using the native app's dependencies. Expo Go supports honest foreground recording; supported native builds can use consented background tasks. Foreground and background points share the encrypted queue and original observation time. The lease contains no API token. Withdrawal, logout, trip closure/authority checks and expiry retain their stop controls.

Actual iOS26.5/Expo Go acceptance passed through the normal App entry and sign-in. A simulator GPS point6.4501,3.4001 reached the office; after switching to Deliveries, a second point6.4506,3.4006 was automatically captured/uploaded with5m accuracy. The office Trip details visibly showed the second point, original/received time and two-point history. Its Fleet Refresh control was used; the main Dispatch view separately auto-refreshes. Stop sharing then rejected further movement (event count stayed2), cleared the current office map and both sessions signed out. No real/hosted location was collected or fabricated.

Physical/signed-installed background, locked-screen, battery, airplane-mode and real travel acceptance remain in GPS-R01/R04 and LRT-002. The existing TestFlight binary is not changed by an Expo/web update. This phase does not claim full production or physical tracking acceptance.
