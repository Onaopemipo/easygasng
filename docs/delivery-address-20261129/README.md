# Delivery-address lookup — 29 November 2026

Published to the existing [EasyGas demo](https://easygas-client-demo.vercel.app/gas-order). Customers can order from Australia or any other country for delivery to a supported Lagos address. Web checkout (gas, product/combined and private phone-order confirmation) uses the shared picker; native gas checkout uses the same address-search service and request lifecycle.

After entering a complete street address and selecting a delivery area, the app waits 1.2 seconds and searches that address within the selected area's governed map bounds. One result places an **unconfirmed** suggestion on the map; multiple results are listed for selection. The customer checks the building/entrance and explicitly confirms the pin. Changing the street/area invalidates the confirmation and stale requests. Neither device GPS nor IP country is an input to address lookup.

Current-location GPS is optional. An overseas GPS result explains how to use the Lagos delivery address and preserves a previously confirmed valid Lagos pin. Empty results, network failure or a busy provider retain map and pasted-coordinate/link fallback. Retry is explicit. Unsupported areas and out-of-area/changed-address pin submissions remain rejected server-side by existing checkout controls.

## Accuracy, provider and privacy

The existing area rectangles are coverage guards, not exact property verification. Address search is an assistance layer: an approximate street result is labelled; a different house number is discarded, never presented as the requested building. No area centre is invented as a found address. The customer must verify and, where necessary, move the pin.

Search uses [Photon's documented API](https://github.com/komoot/photon/blob/master/docs/api-v1.md) and OpenStreetMap data. The [public server policy](https://github.com/komoot/photon#demo-server) permits reasonable use without availability guarantees. `EASYGAS_ADDRESS_SEARCH_URL` can switch the server-side HTTPS Photon endpoint without changing clients; production volume should use an appropriately provisioned service. Existing production/provider acceptance holds remain.

Only the street and selected delivery area/city/country are sent to the geocoder. Recipient names, phones, session tokens and the buyer's GPS/IP are not sent. Requests to EasyGas use POST with no-store responses. No raw address is stored in rate-limit records or logged by this implementation. An in-memory hashed-key cache holds at most 100 results for five minutes. A database-backed global cap permits 20 upstream searches/minute across instances; timeouts, payload limits and redirect rejection bound provider calls. The provider URL is server-controlled; no caller-supplied URL can be fetched.

## Executed acceptance

- [23 focused/regression checks](tests.txt): real web/native picker rendering; no automatic GPS/confirmation; exact coordinate-only payload; stale request/address handling; real database provider bounds/cache/budget/failure checks; canonical checkout creates the driver destination; geographic negatives, saved addresses, private order links and existing Admin governance/runtime grants.
- [Actual local browser checkout](browser.json), [run log](browser.txt): browser GPS set to Australia, real Photon response for a Lagos address, explicit confirmation, current-location preservation, address edit and provider-failure/manual fallback. Real HTTP checks reject foreign origins, oversized payloads and unsupported areas. Disposable synthetic database only; no business writes from the browser verifier.
- [Working-copy checks](root-tests.txt): 23 pass, including five additional existing root checkout/private-link assertions; [root web types](root-web-types.txt) and [root native types](root-native-types.txt) pass.
- [Web types](web-types.txt), [native types](native-types.txt) and [production web build](build.txt) pass.
- Desktop/phone screenshots show the real checkout picker. Native acceptance uses actual components in the renderer; no newly installed physical iOS/Android or signed/TestFlight binary acceptance is claimed.

The [requirements matrix](../traceability/delivery-address-20261129-rtm.md) retains all five requirements, including release/device limitations. Earlier production NO-GO and unrelated audit/native/offline/import holds are preserved. No schema migration, new financial formula, order-state transition or privilege grant is introduced.

The release suite was expanded from the initial 18 to 23 by retaining the five existing working-copy checkout/private-link assertions in the isolated release checkout. Both final runs pass; no assertions were removed.

## Published demo acceptance

[Release](release.json) is source `a800455`, Ready on the existing demo. All **522 remote uploaded source hashes** match the exact reviewed archive ([candidate/source evidence](candidate.json)); existing read-only release schema guards and production build passed. [Hosted browser/HTTP results](hosted-browser.json) pass all six checks with an Australia-based browser location; the verifier made no business-record writes and revoked its own session. Signed mobile/TestFlight remains the previous version until a new native build is produced.

The hosted harness initially filled server-rendered inputs before React hydration and was corrected to wait for an interactive checkout before entering data. The final hosted flow passes; no failed run is counted as acceptance.
