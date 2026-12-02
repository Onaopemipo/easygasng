# Dispatch queue loading and daily button spacing

Published 30 November 2026 to the existing [client demo](https://easygas-client-demo.vercel.app/admin/deliveries). Application source d875005, deployment dpl_9P821cYxYSoJf7FXqqW4CJuUM5pR, READY; all 534 remote source file hashes match the exact committed archive.

The previous queue read took 18,866ms in a direct hosted read. The page supplied a 10-second abort signal to the shared read helper, which converted that timeout to the visible “The read was cancelled.” error. The same error was reproduced in the actual Chrome office page before release. The daily actions used modal-only footer styling, so the Dispatch Centre had no gap.

The queue now uses the existing bounded 20-second read budget including its body, retries a temporary failure once, silently cancels reads on branch changes/unmount, and prevents old responses replacing a current branch. Persistent connection failures retain any last confirmed rows with recovery guidance and disable assignment until refreshed. Reads never retry assignment or record measurements.

Daily readiness runs the same canonical fulfilment, vehicle, driver-availability and visit checks for the active daily driver, without enumerating every candidate or their workload. Follow-up alert reads skip repeated eligibility probes. Candidate and stable hosted queue reads took 14,579ms and 13,507ms respectively; these are observations, not a general performance guarantee. Explicit assignment still revalidates authority, payment, gas, version and idempotency transactionally.

The new action row has a 12px gap and wraps. Actual desktop and 390px browser checks confirmed a horizontal/vertical 12px gap and 50px-high buttons. Queue open and reload showed four eligible assignment buttons and no cancellation error. The additional gas form was opened/cancelled without any order, gas or delivery mutation. The existing automatic follow-up poll may create deduplicated office notices; this was not represented as a completely write-free browser test.

Validation: 1,484 regression cases, zero failures/skips; two separately executed tamper controls; types and production web build; six candidate and six stable security/read probes; three browser cases. Evidence is recorded in the linked matrix and JSON/text files in this directory. Screenshot evidence: desktop.png, narrow.png and before.png. The stable browser QA session and CLI sessions were signed out, temporary viewport reset, and the isolated PostgreSQL test cluster stopped.

No migration, signed iOS build, business configuration change or removal of existing production/import/retain-all/provider/hosting/device/offline holds. [Requirements matrix](../traceability/delivery-queue-read-20261130-rtm.md). All six prior DF29 requirements remain retained.

Workspace integration copied only the35committed phase paths. All8,128 original inputs outside the phase, root branch and Git index remained unchanged;8working-copy regression/source/matrix checks and web types passed. See workspace-integration.json and workspace-tests.txt.
