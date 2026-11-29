# Database review

The existing Postgres review guidance was applied to migration083 and the real restricted-role tests: explicit minimum privileges, forced row security, indexed capability/expiry lookup and short consistently ordered transactions. Primary key and unique token digest cover capability lookup; `(order_id,created_at DESC)` covers order reuse/profile eligibility/revocation. Profile/link actions lock customer→order→link consistently with payment preparation. Provider network I/O remains outside database transactions. Canonical payment quote/posting uniqueness and immutable financial ledgers remain.

Independent PostgreSQL connections execute concurrent quote/initialize/verify under actual `easygas_server` policies and produce one provider initialization/posting/payment/confirmation. The operator packet is applied to an isolated pre083 database and preserves a real existing branch record; actual hosted owner application separately verifies runtime grants and 25 retained business table fingerprints. No application runtime DDL, table DELETE, public-role grant, broad ALL grant, hosted test order or financial rewrite is added.

Existing production NO-GO remains. These tests verify software isolation/concurrency and the additive demo migration; they do not certify physical gas handling or real provider operations.
