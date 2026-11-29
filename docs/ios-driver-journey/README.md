# iOS driver journey acceptance — 25 November 2026

The driver journey was exercised in **Expo Go 58.0.7 on iOS 26.5**, on the existing **EasyGas First Sign-In QA** iPhone simulator. The actual current driver screens used the canonical authenticated API, business services, migrations and a disposable PGlite database. Phone-payment verification used a synthetic provider; no hosted orders, real payment, customer messages or physical gas delivery were performed.

## Repairs

| Problem found | Correction |
| --- | --- |
| Saving the actual native refill form failed with `A stable operationKey is required` | NativeForm now includes bulk operations in its existing stable operation identity handling. Retrying a lost response retains the key and does not dispense twice. |
| Shared EasyGas opened the driver workspace but only the separate local driver shell enabled camera capture | Shared configuration now enables driver capture and supplies the camera permission description. Microphone remains disabled; capture still requires consent and platform permission. |
| iOS rejected the photo before making an HTTP request: `Unsupported FormDataPart implementation` | The uploader now sends an Expo File directly through expo/fetch. A legacy URI object and a File slice backed by an unsupported React Native Blob both fail on this runtime; neither remains in the corrected path. The temporary decrypted file is removed in finally. |
| A temporary HTTP upload failure could become a permanent review conflict | Server 5xx failures retain retryable encrypted evidence. Authentication refresh remains retryable; denied or changed assignments retain review controls. |
| Two rapid photo-button presses could launch two pickers | A synchronous capture guard prevents overlapping picker/queue operations. Cancellation and failures release it. |
| Acceptance and departure controls shared a React key | Keys now distinguish the controls, preventing the duplicate-child warning and uncertain component identity. |
| Acceptance guidance remained beneath the delivered confirmation | Acceptance notices are now bound to the same order/attempt while it is still awaiting pickup. They disappear when the visit progresses. |

The supported file upload follows the [Expo filesystem upload contract](https://docs.expo.dev/versions/v58.0.0/sdk/filesystem/#uploading-files-using-expofetch); the local installed SDK serializer is also exercised by the regression test.

## Acceptance evidence

- [Fresh complete iOS XCTest journey](evidence/verified-journey.log) and [executed test source](evidence/verified-journey.swift): accept the order, explicitly check the load, start delivery, record arrival, record the cumulative 106,000 g meter reading for a 6 kg supply from an initial 100,000 g reading, reject completion without photo, select a consented synthetic image through the actual iOS picker, retain it through one HTTP 503, retry upload and complete delivery. The completed screen must offer Back to Orders and omit the stale acceptance hint.
- [Canonical server readback](evidence/verified-server-readback.json) and [private proof metadata](evidence/verified-private-proof.json): actual assigned-driver requests and resulting order/attempt/payment/load state. These contain only disposable synthetic data. The image is a generated green fixture, not evidence of physical fulfilment.
- [Native completion screenshot](evidence/verified-delivery.png), [runtime/source alignment](evidence/runtime-verification.json), [reviewed source continuation](reviewed-source.json).
- [Production configuration introspection](evidence/native-config-introspection.json) confirms the camera permission description and capability flag, unchanged bundle identity and absent microphone usage description. This is a configuration check, not an installed-device permission test.
- [69 focused regression checks](evidence/final-regression.txt): actual NativeForm/service integration with a lost committed response, real SDK multipart serialization and encrypted queue replay, denied/cancelled/double photo capture, assignment/branch boundaries, measured refill and private-photo guards, existing native screens and dependency checks. [Native types](evidence/native-types.txt).
- [Saved evidence checks](evidence/evidence-validation.txt) and [all-phase requirements checks](evidence/traceability.txt). Earlier failures are retained as diagnostic evidence, including the [missing operation key](evidence/reproduced-missing-operation-key.json), [initial double-capture failure](evidence/reproduced-double-capture.txt), and [pre-repair runtime upload errors](evidence/reproduced-upload-errors.txt). Final passing evidence is listed separately.

Earlier simulator attempts exposed actual defects and some XCTest locator/runner refresh issues. Only the final fresh journey is counted as the full UI acceptance run. No simulator operation is presented as real customer delivery or physical-camera acceptance.

## Scope and release limits

The simulator exercised **approved gallery selection**, encrypted native storage, actual multipart upload and completion. It cannot take a new physical camera photograph. Physical iPhone camera permissions/capture/retakes, a newly signed archive and installed TestFlight acceptance remain **open**. This phase did not build or upload a new EasyGas binary; it built only a disposable XCTest runner/test host. Existing TestFlight **0.1.0 (5)** is unchanged and does not contain these repairs. Camera permission configuration requires a new signed build.

The fixture intentionally supplies an approved vehicle/meter/load, verified prepayment, qualified driver and reviewed branch address. It does not certify actual operations setup, navigation/GPS, background execution, network performance, real provider payments, accessibility or production scale. Existing production **NO-GO**, actual-import hold and retain-all instructions remain unchanged. No hosted database migration or deployment was made.

See the updated [driver operating steps](../user-manual/seamless-ordering.md#driver-journey), [focused acceptance matrix](../traceability/ios-driver-journey-rtm.md) and the preserved **SEAM-09** requirement in the [original ordering matrix](../traceability/seamless-ordering-rtm.json).

## Repeat the bounded test

Run the focused Node tests and native type check from the repository, then start `node --import tsx scripts/preview-ios-driver-journey.ts` with no DATABASE_URL or production environment. It creates its own discarded database and binds only to 127.0.0.1:3166. Use an isolated copy of current apps/mobile plus packages for Expo Go, with the [retained QA entry](evidence/harness-entry.tsx), preserving the normal mobile entry and existing preview ports. The entry obtains a disposable driver session from that loopback fixture, so sign-in itself is outside this acceptance scope. Enable gallery only in this synthetic fixture.

The retained XCTest source targets Expo Go and the synthetic 25 November image in the QA simulator. Seed a generated image with simctl addmedia, configure a single transient upload failure using POST /qa/fail-upload, and run the test. Refresh the isolated Expo runtime after source edits and reinstall the disposable test runner after changing its test source; do not alter existing user previews or published builds. Photo, meter, customer identity and provider fixtures must never be copied into a business delivery record.
