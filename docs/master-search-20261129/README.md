# Smart master search — 29 November 2026

The Admin header now finds orders, customers, staff, products, cylinders and professional services. Search by full or partial order reference, public customer ID, name, email, formatted phone number, product SKU or cylinder serial. Multiple words can appear in either order. Exact identifiers rank first; one stable combined page returns ten records with an accurate More results control.

Use `customer: Ada`, `order: 460F1409`, `product: hose` or another supported record prefix to narrow the result type. Plain phrases such as **start day**, **gas price**, **delivery fee** and **reward points** also offer permitted workspace shortcuts. Selecting a result opens the exact authorised record. Product and service links retain the branch as part of the record identity. An order outside the initial 200-record list was opened and reopened in the actual browser.

The combobox supports arrow keys, Enter, Escape and Cmd/Ctrl K. It has clear, empty, loading, timeout, error and retry states. Responses are tied to the query, page and current access identity; late aborted responses cannot restore previous results. Closing a detail consumes its deep-link parameter through Next's native-history integration, so the same result can be opened again without reloading the application. The phone dropdown stays within the viewport.

## Authority and boundaries

Search reads canonical orders/users/cylinders/service_catalogue/inventory/products. The server derives scope and allowed modules from navigationAccess and the current authenticated actor. It does not accept client role or branch overrides. SQL is parameterised; percent, underscore and backslash are literal. The existing GET-only handler, current-session checks and per-user persistent search budget remain. Search never changes stock, orders, loyalty balances, settings or access grants. Detail screens retain their existing mutation and verification controls; staff search opens a read-only profile.

A sealed, bounded source continuation records the ten affected application paths against ba0b7ed. Original source manifests, witness documents and production decisions remain intact. Unknown historical inputs, modified source and altered seals fail. There is no schema migration, rewards activation or new native binary. Original production NO-GO, import/retain-all, provider, signed/physical-device and offline holds remain in their original matrices.

## Acceptance

The [requirements matrix](../traceability/master-search-20261129-rtm.md) retains all five approved requirements with zero exclusions. Ten actual synthetic browser cases cover older-order reopening, customer public ID and national phone, staff, product, service, cylinder, daily shortcut, specific Settings shortcut, retry, keyboard and phone layout. Backend negatives cover unauthorised roles, foreign/inactive branches, revoked menus, forged scope and literal injection/wildcards. HTTP checks retain authentication, GET-only reads and a per-user 60-search budget.

Final retained-suite, source-integrity, build, exact uploaded-source and existing-demo acceptance results are recorded in release.json when complete. Earlier failed browser attempts exposed the consumed-link and focused-shortcut defects; final browser.json supersedes those attempts. No hosted business mutation is used for acceptance.

Final release: 1464/1464 retained checks plus 1 isolated source-integrity case pass,0 failures/skips. Final browser 10/10, candidate 6/6, stable 6/6; all 531 uploaded hashes match 6861477. Existing demo is updated. Web/native types, production build and root integration 7/7 pass. Earlier source-version failure is retained in full-suite.txt and resolved by full-suite-final.txt.
