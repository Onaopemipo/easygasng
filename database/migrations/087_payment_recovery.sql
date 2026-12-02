-- Local-first payment recovery. No backfill, provider activation or balance rewrite.
CREATE TABLE payment_refunds (
 id text PRIMARY KEY, credit_id text NOT NULL REFERENCES credit_requests(id),
 posting_id text NOT NULL REFERENCES payment_postings(id), reference text NOT NULL UNIQUE,
 amount_kobo bigint NOT NULL CHECK(amount_kobo>0), approved_by text NOT NULL REFERENCES users(id),
 approval_reason text NOT NULL, state text NOT NULL DEFAULT 'approved'
 CHECK(state IN ('approved','checking','pending','processing','processed','failed','needs_attention','unknown')),
 provider_id text UNIQUE, lease_until timestamptz, lease_token text, checked_at timestamptz,
 created_at timestamptz NOT NULL DEFAULT now(), UNIQUE(credit_id,posting_id)
);
CREATE INDEX payment_refunds_recovery ON payment_refunds(state,lease_until);
CREATE FUNCTION preserve_payment_refund() RETURNS trigger LANGUAGE plpgsql AS $$ BEGIN
 IF NEW.id<>OLD.id OR NEW.credit_id<>OLD.credit_id OR NEW.posting_id<>OLD.posting_id OR NEW.reference<>OLD.reference OR NEW.amount_kobo<>OLD.amount_kobo OR NEW.approved_by<>OLD.approved_by OR NEW.approval_reason<>OLD.approval_reason OR NEW.created_at<>OLD.created_at OR (OLD.state='processed' AND NEW.state<>'processed') OR (OLD.provider_id IS NOT NULL AND NEW.provider_id IS DISTINCT FROM OLD.provider_id) THEN RAISE EXCEPTION 'Refund authority and processed outcome are immutable'; END IF; RETURN NEW; END $$;
CREATE TRIGGER payment_refund_authority BEFORE UPDATE ON payment_refunds FOR EACH ROW EXECUTE FUNCTION preserve_payment_refund();
CREATE TRIGGER payment_refund_no_delete BEFORE DELETE ON payment_refunds FOR EACH ROW EXECUTE FUNCTION prevent_record_mutation();
CREATE TABLE payment_refund_observations (
 id text PRIMARY KEY,refund_id text NOT NULL REFERENCES payment_refunds(id),state text NOT NULL,source text NOT NULL CHECK(source IN ('provider_verify','transport_unknown')),created_at timestamptz NOT NULL DEFAULT now()
);
CREATE TRIGGER payment_refund_observations_immutable BEFORE UPDATE OR DELETE ON payment_refund_observations FOR EACH ROW EXECUTE FUNCTION prevent_record_mutation();
CREATE TABLE payment_settlement_reviews (
 id text PRIMARY KEY,branch_id text NOT NULL REFERENCES branches(id),provider_reference text NOT NULL,
 bank_reference text NOT NULL,bank_amount_kobo bigint NOT NULL CHECK(bank_amount_kobo>=0),
 adjustment_kobo bigint NOT NULL,adjustment_reason text NOT NULL,expected_kobo bigint NOT NULL,
 variance_kobo bigint NOT NULL,state text NOT NULL CHECK(state IN ('matched','discrepancy')),
 snapshot jsonb NOT NULL,request_key text NOT NULL UNIQUE,request_hash text NOT NULL,
 reviewed_by text NOT NULL REFERENCES users(id),created_at timestamptz NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX payment_settlement_provider_once ON payment_settlement_reviews(lower(provider_reference)) WHERE state='matched';
CREATE UNIQUE INDEX payment_settlement_bank_once ON payment_settlement_reviews(lower(bank_reference)) WHERE state='matched';
CREATE TABLE payment_settlement_items (
 posting_id text PRIMARY KEY REFERENCES payment_postings(id),review_id text NOT NULL REFERENCES payment_settlement_reviews(id)
);
CREATE TRIGGER payment_settlement_reviews_immutable BEFORE UPDATE OR DELETE ON payment_settlement_reviews FOR EACH ROW EXECUTE FUNCTION prevent_record_mutation();
CREATE TRIGGER payment_settlement_items_immutable BEFORE UPDATE OR DELETE ON payment_settlement_items FOR EACH ROW EXECUTE FUNCTION prevent_record_mutation();
DO $$ DECLARE t text; BEGIN
 FOREACH t IN ARRAY ARRAY['payment_refunds','payment_refund_observations','payment_settlement_reviews','payment_settlement_items'] LOOP
 EXECUTE format('ALTER TABLE %I ENABLE ROW LEVEL SECURITY',t); EXECUTE format('ALTER TABLE %I FORCE ROW LEVEL SECURITY',t);
 IF EXISTS(SELECT 1 FROM pg_roles WHERE rolname='easygas_server') THEN
 EXECUTE format('GRANT SELECT,INSERT ON %I TO easygas_server',t);
 IF t='payment_refunds' THEN EXECUTE format('GRANT UPDATE ON %I TO easygas_server',t); END IF;
 EXECUTE format('CREATE POLICY server_only ON %I TO easygas_server USING(true) WITH CHECK(true)',t);
 END IF; END LOOP;
END $$;
-- Support bounded finance windows, keyset cursors and principal reservation checks.
CREATE INDEX payment_postings_window ON payment_postings(created_at DESC,id DESC);
CREATE INDEX payment_exceptions_window ON payment_exceptions(created_at DESC,id DESC);
CREATE INDEX payment_refunds_posting ON payment_refunds(posting_id);
CREATE INDEX payment_settlement_branch_window ON payment_settlement_reviews(branch_id,created_at DESC,id DESC);
