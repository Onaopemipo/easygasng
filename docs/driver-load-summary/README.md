# Driver load summary repair

The driver screenshot exposed `JSON.stringify(order.manifest)` and internal workflow commentary. That is a presentation defect. The order’s6000grams now display as **6 kg gas** in a labelled **Load for this delivery** panel. Internal IDs, JSON keys and cylinder-capacity metadata are omitted. Separately sold products retain quantities/names and applicable allocated cylinder serials. Unavailable data is labelled unknown; the component does not invent zero quantities or readiness.

The driver receives a short load-check instruction and **Confirm gas ready** for a refill, or **Confirm pickup** for physical products. The pickup note remains separate from note-free **Accept order**. The original complete manifest is still sent unchanged to `delivery.pickup`; all ownership, version, payment, load custody, qualification and dispatch gates remain authoritative. No customer-cylinder registration or inspection workflow is added.

The directions message is unrelated to this display defect. Navigation still requires dispatch’s verified destination; no address/pin is confirmed by this repair.

Actual React render tests cover gas quantities, product names/serials, missing/malformed values, dark/light colours and nonmutation. The existing actual-JSX pickup input and canonical server journey are rerun. Exact source proofs retain the prior acceptance hashes through a new, narrowly scoped continuation. Current mobile types and iOS JavaScript export are verified without creating a signed binary or changing any hosted business record.

See the [requirements matrix](../traceability/driver-load-summary-rtm.md). No backend/web deployment, migration, provider activation or signed native release is part of this native presentation repair. Existing production NO-GO, import, provider, retention and physical/native release holds remain unchanged.
