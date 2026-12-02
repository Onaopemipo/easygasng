# Native offline UX and remaining local acceptance — 2 December 2026

This continuation implements the requested offline field experience and completes further local acceptance without hosting, live providers or new mobile binaries. One vehicle and office-controlled assignment remain. Existing production **NO-GO**, retain-all and actual historical-import holds remain.

[Traceability](../traceability/offline-local-20261202-rtm.md) · [Operating guide](../user-manual/offline-field-notes.md) · [Exact source continuation](source-changes.json)

## What changed

**Saved assignment notes.** The driver and technician workspaces now expose one **Saved notes and drafts** shortcut inside their existing safe-area content. The normal tabs, GPS controller and in-progress forms remain mounted. The shortcut opens a bounded sheet with search, ten-note pages and read-only assignment detail. Saved driver instructions include canonical requested gas/products and contact/address instructions; service notes include scoped appointment details. The cache contains no prices, billing authority, delivery verification codes, passwords, payment credentials, access tokens or GPS-trip authority.

**Restart without connection.** After one successful online field sign-in, a failed session refresh can offer saved notes without constructing an authenticated driver/technician from cached data. Reconnection restores identity only from the real `me` response. A server403/401 removes the offline reading entry; expiry, another session, another backend and account/branch mismatch fail closed. Session metadata uses the existing server session expiry rather than inventing a longer offline login. Accurate device time remains necessary; offline notes never authorize server operations.

**Encrypted storage.** A separate device-only, when-unlocked Keychain/Keystore key protects authenticated encrypted notes. The existing field-queue key is not reused for the cache and is not deleted by cache invalidation. A new encrypted file is fully written before its secure descriptor becomes current; interrupted disk/keychain writes leave the previous descriptor readable. A bounded200-note limit is explicitly disclosed. Technician active-job pages and scoped details are saved in the background; ordinary reads continue to return actual server responses, never cached authority.

**Draft review.** Retained delivery/service requests and consented photographs can be reviewed in pages of ten. Nested findings/checklist/readings remain readable while secrets and operation credentials are hidden. **Keep for office review** preserves the original encrypted payload and operation key and pauses the entire job, including earlier queued records. Review decisions append encrypted, ordered journals. An interrupted journal publication is held on reread. Nothing offers to discard an unconfirmed request.

**Recovery.** A confirmed original operation receipt reconciles the retained copy without resubmitting it. Otherwise a user must check current ownership, branch, attempt and version before releasing a hold. Existing server checks remain final. Chargeable work starts, reports/publication and unsupported actions cannot be released into automatic replay. Read requests have bounded deadlines and abort signals; uncertain recovery outcomes retain evidence and never imply success. A later network response cannot turn the read-only cache into a work acknowledgement.

## Additional local acceptance

- 206 actual synthetic payment postings are created through the canonical payment orchestrator with an injected test provider. Both report pages are reachable with stable totals, no duplicate IDs, exact wallet liability and actual finance/customer branch boundaries.
- A505-recipient synthetic in-app campaign runs through approval, multiple worker batches, opt-out, quiet-hour delay, branch movement, completion, repeat processing and cancellation. No SMS/WhatsApp/email provider is invoked or claimed delivered.
- Existing service settlement/credit/void/material, dispatch custody/assignment, offline GPS, authorization, financial and source-protection regressions remain in the full local suite. Current Admin single-review policy is retained; no new approval layer or automatic driver assignment is introduced.

## Evidence and limits

[Focused execution](evidence/focused-final.txt) covers real cryptography, reconstructed durable-store reads, simulated storage faults, actual native components on React native-host shims, extracted actual App startup/reconnect code, server dispatch/SQL fixtures, source tampering and the larger finance/campaign datasets. The I/O and renderer shims do not prove physical iOS/Android Keychain, filesystem, background, lock/process-death, camera, accessibility or installed-layout behavior. Those remain separate physical-device gates.

[Source/traceability regression](evidence/source-trace-regression.txt), [full regression](evidence/full-regression.txt), [web build](evidence/web-build.txt), [web types](evidence/web-types.txt) and [native source types](evidence/native-types.txt) record executed results. Exact final counts are recorded in the traceability execution summary after completion. Focused and broad cases overlap and are not added into a false whole-project percentage.

No Expo/native app build, native export, installation, signing or store submission was run. Node test-harness compilation and the web production build are local tests, not mobile binaries. Existing signed-artifact preservation checks remain in the regression suite. No schema migration was added, no hosted database changed, no real message or money sent, no import performed and no destructive record-retention action introduced.

## Source and data preservation

Eleven explicitly authorized application paths advance through a separate exact-hash continuation. Original committed predecessors and the previous32-path local-phase manifest remain intact. Unknown hashes, modified runtime files and forged scope manifests fail closed. Existing source-protection tests follow the newly authorized continuation instead of rewriting historical evidence. The pre-work file snapshot, branch/staging checks and generated-output accounting are recorded in the phase preservation evidence.

The new server response only adds scoped field-session reading metadata to authenticated driver/technician `me` responses, and branch/technician identity to the already-scoped technician job projection. It adds no permission or mutation endpoint. All actual order, service, payment, stock, safety, proof, assignment and GPS authority stays in the existing backend.

## Remaining gates

The locally testable offline cache/read/review/recovery work is implemented. Installed physical-device/lifecycle acceptance remains unexecuted under the explicit no-build instruction. Commercial hosting/monitoring/off-site recovery and live merchant/channel/road-provider contracts and acceptance remain open. Business decisions concerning refund fees, mixed-payment allocation, wallet funding reversals/chargebacks and independent finance/safety/release acceptance remain in their original matrices; no financial policy was guessed or activated. SMS inbound opt-out remains dependent on an agreed provider contract rather than an invented webhook schema.

All original requirements, scenarios, native feature leaves and gates remain counted. This is local implementation/acceptance, not a production release or whole-project GO.


## Final local execution

The full PostgreSQL-enabled suite ran1,632 cases:1,631 passed,1 failed,0 skipped. FC-02 caught a new search input importing the platform control directly. The product now uses the existing shared native typography input; no test expectation was weakened. All13 affected input/UI checks and all21 offline/local acceptance checks pass on the corrected source. The original failure is preserved in the full log. Source/traceability checks are rerun after the final source seal; their result and preservation details are in the [final acceptance record](evidence/final-acceptance.json). These overlapping reruns are not additional whole-project coverage.

Web production build, web typecheck and native source typecheck pass. Device Hub has no accessible window (`cgWindowNotFound`), so no installed-device test is claimed. No new iOS/Android build, export or installation was performed. Original production NO-GO and all external/device/business gates remain.
