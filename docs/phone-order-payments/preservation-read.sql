SELECT current_database() AS database,current_user AS actor,clock_timestamp() AS captured_at,
 (SELECT max(version) FROM easygas_private.schema_migrations) AS migration,
 (SELECT jsonb_object_agg(tablename,md5(query_to_xml(format('SELECT count(*) AS rows,md5(COALESCE(string_agg(to_jsonb(t)::text, %L ORDER BY to_jsonb(t)::text),%L)) AS digest FROM easygas_private.%I t','','',tablename),false,true,'')::text)) FROM pg_tables WHERE schemaname='easygas_private' AND tablename NOT IN ('schema_migrations','sessions','auth_attempts','audit_events','users','phone_order_payment_links')) AS business_fingerprints,
 (SELECT md5(query_to_xml('SELECT id,name,email,role,branch_id,active,provisional FROM easygas_private.users ORDER BY id',false,true,'')::text)) AS identity_fingerprint,
 (SELECT count(*) FROM easygas_private.audit_events) AS audit_count;
