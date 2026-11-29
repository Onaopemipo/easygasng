# Ready-driver selection and radio visibility repair

User report,25November2026: ready drivers appeared selectable but the radio was disabled when an unrelated order prerequisite was pending. The screenshot's actual pending requirement is business confirmation of delivery-address coverage.

The shared picker had correctly grouped candidates by `driverReady`, but disabled the radio using combined `ready` (driver plus order). It now permits a **draft local choice** for a driver-ready candidate while order preparation is pending. Final Orders/Dispatch buttons and backend checks still require combined readiness. No payment, address, stock, vehicle, privilege or release-control gate was relaxed.

Ready labels fill the card hit area; radios are26px circles with strong green borders/dots, selected-card outline/Selected badge and3px keyboard-focus outline. Blocked/release-disabled/global-disabled/loading states remain disabled. The status explains why the chosen driver still cannot be assigned. Native radio semantics, Space selection and forced-colour fallback remain.

Actual Orders browser acceptance covers row click, refresh clearing, keyboard selection/focus, pending-coverage submit remaining disabled and390pxviewport layout. A first measurement found global input min-height stretched the radio to40px; the scoped min/max dimensions were corrected and the actual browser now measures26×26px. Label targets measured76pxdesktop/94pxnarrow. No address confirmation or assignment was submitted through the browser.

Connected disposable server acceptance proves a ready driver still cannot be assigned until genuine current coverage is confirmed; assignment succeeds afterwards.14focused and13source-check cases pass, with no failures/skips. The earlier1324-test PPAY suite remains historical evidence, not re-labelled as a fresh full run for this presentation-only change. Existing server submission, backend, schema and native bytes remain unchanged in the isolated release.

[Matrix](../traceability/driver-selection-rtm.md) · [Driver guide](../user-manual/driver-assignment.md) · [Source isolation](evidence/source-isolation.json).

Existing production NO-GO/import/retain-all, external messaging/live-payment and native/physical holds remain. No new mobile binary, business record or operational confirmation is created by this repair. Final hosted source/UI/state and own-session cleanup evidence is recorded in the matrix/release record.

Published to the [existing demo](https://easygas-client-demo.vercel.app): READY `dpl_DBJyJsCPctaE8Jd6MNiUT6cU42Vv`, archive `a81193ca9e9dabb075b129ae0c55129446394afd`,472exactfiles. Two reviewed presentation/style files changed;470published files remain identical.2baseline/3candidate/3stable/1cleanupgroups and actual published card click/26pxradio/selected badge pass. The reported order was independently already Assigned to Demo QA Delivery Driver when the browser opened it; a different preparing demo order was used for the discarded selection-only check. No assignment or coverage confirmation was submitted. Only own3API/1browser sessions revoked. [Final release evidence](evidence/release-verification.json).
