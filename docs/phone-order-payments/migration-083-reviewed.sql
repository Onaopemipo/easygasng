-- Reviewed phone-order payment migration083, existing demo only.
-- Neon: silent-sun-90759854 / br-old-cloud-baisdpke / neondb / easygas_private.
-- Additive schema and narrowly scoped existing server-role grants. No business-row rewrite.
BEGIN;
SET LOCAL search_path=easygas_private,pg_catalog;
SET LOCAL lock_timeout='5s';
SET LOCAL statement_timeout='30s';
DO $$ BEGIN
 IF current_database()<>'neondb' OR current_user<>'neondb_owner' OR current_schema()<>'easygas_private' THEN RAISE EXCEPTION 'Wrong migration database, role or schema'; END IF;
 IF NOT EXISTS(SELECT 1 FROM schema_migrations WHERE version='082') THEN RAISE EXCEPTION 'Migration082 prerequisite missing'; END IF;
 IF EXISTS(SELECT 1 FROM schema_migrations WHERE version='083') THEN RAISE EXCEPTION 'Migration083 already recorded; inspect before retry'; END IF;
 IF NOT EXISTS(SELECT 1 FROM pg_roles WHERE rolname='easygas_server') THEN RAISE EXCEPTION 'Existing runtime parent role missing'; END IF;
END $$;
LOCK TABLE schema_migrations IN EXCLUSIVE MODE;
-- Additive phone-order capability. No account, order, stock or financial data is invented.
CREATE TABLE phone_order_payment_links (
 id text PRIMARY KEY, order_id text NOT NULL REFERENCES orders(id),
 customer_id text NOT NULL REFERENCES users(id), created_by text NOT NULL REFERENCES users(id),
 token_hash text NOT NULL UNIQUE, sealed_token text NOT NULL,
 order_fingerprint text NOT NULL, profile_hash text, profile_completed_at timestamptz,
 expires_at timestamptz NOT NULL, revoked_at timestamptz, created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX phone_order_payment_links_order ON phone_order_payment_links(order_id,created_at DESC);
ALTER TABLE phone_order_payment_links ENABLE ROW LEVEL SECURITY;
ALTER TABLE phone_order_payment_links FORCE ROW LEVEL SECURITY;
DO $$ BEGIN IF EXISTS(SELECT 1 FROM pg_roles WHERE rolname='easygas_server') THEN
 GRANT SELECT,INSERT,UPDATE ON phone_order_payment_links TO easygas_server;
 -- Profile completion may update the pending order destination; no amount/ledger grant is added.
 GRANT UPDATE(address,payment_method) ON orders TO easygas_server;
 CREATE POLICY server_only ON phone_order_payment_links TO easygas_server USING(true) WITH CHECK(true);
END IF; END $$;

INSERT INTO schema_migrations(version) VALUES('083');
DO $$ BEGIN
 IF NOT (SELECT relrowsecurity AND relforcerowsecurity FROM pg_class WHERE oid='phone_order_payment_links'::regclass) THEN RAISE EXCEPTION 'Forced RLS missing'; END IF;
 IF NOT (has_table_privilege('easygas_server','phone_order_payment_links','SELECT') AND has_table_privilege('easygas_server','phone_order_payment_links','INSERT') AND has_table_privilege('easygas_server','phone_order_payment_links','UPDATE')) THEN RAISE EXCEPTION 'Scoped server access missing'; END IF;
 IF has_table_privilege('easygas_server','phone_order_payment_links','DELETE') OR has_schema_privilege('easygas_demo_runtime','easygas_private','CREATE') THEN RAISE EXCEPTION 'Unexpected runtime delete or DDL permission'; END IF;
 IF NOT (has_column_privilege('easygas_server','orders','address','UPDATE') AND has_column_privilege('easygas_server','orders','payment_method','UPDATE')) THEN RAISE EXCEPTION 'Pending phone order update grants missing'; END IF;
END $$;
COMMIT;
SELECT version,applied_at FROM easygas_private.schema_migrations WHERE version IN ('082','083') ORDER BY version;
