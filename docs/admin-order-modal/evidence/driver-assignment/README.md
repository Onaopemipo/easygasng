# Keep the order open after driver assignment — 25 November 2026

The status action previously used Orders' general save-and-close callback. Successful driver assignment now uses the existing keep-open refresh path. The same modal returns to Overview, clears the completed form's dirty state, displays **Driver assigned. You can continue with this order.**, and refreshes the authoritative driver/status/version. **Start delivery** opens a new action form for the assigned state rather than retaining the old assignment form. Other status actions retain their existing behaviour, and Close remains explicit.

Nineteen focused checks passed with zero failures/skips: actual Orders/confirmation/assignment components, failed/unready assignment and retry, authoritative selected driver/version payload, fresh next-action form, prior address-confirmation continuity, scoped order regressions and historical source integrity. Web type checking passed. The transport is synthetic; tests did not assign or change a hosted customer order. Original server role/branch/version/readiness/payment/load/proof/reconciliation checks remain intact.

Published to the existing [client demo](https://easygas-client-demo.vercel.app), Ready deployment `dpl_7wo4JG6khVnyk9ZY2uPjayqA1YU2`. All 480 published paths and SHA1s match the reviewed upload: one web application file changed, 479 retained, no additions/removals. Stable alias and candidate/stable ready/demo API responses verified. [Release evidence](release.json). No backend/database/native changes, new mobile binary, provider activation or broader production acceptance. Original production NO-GO, physical/provider/accessibility/native acceptance, actual-import hold and retain-all decisions remain.

[Regression output](regression.txt), [web types](types.txt), [reviewed source](reviewed-source.json), [stable matrix](../../../traceability/admin-order-modal-rtm.md).

Final all-phase [traceability validation](traceability.txt):2 passed,0 failures/skips. All four requirements and gates remain represented; no exclusions.
