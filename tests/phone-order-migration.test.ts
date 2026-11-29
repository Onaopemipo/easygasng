import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs/promises";
import { Pool } from "pg";
import { id } from "../apps/web/lib/auth";
const enabled =
  process.env.EASYGAS_ENABLE_LOCAL_PG_TESTS === "yes" &&
  !!process.env.EASYGAS_TEST_POSTGRES_URL;
test(
  "PPAY-MIGRATION: the exact operator packet applies additively after082, preserves existing rows, forces RLS and denies runtime DDL/delete",
  { skip: enabled ? false : "Explicit disposable PostgreSQL required" },
  async () => {
    const u = new URL(process.env.EASYGAS_TEST_POSTGRES_URL!);
    assert(
      ["localhost", "127.0.0.1"].includes(u.hostname) &&
        u.pathname.startsWith("/easygas_test") &&
        !process.env.DATABASE_URL,
    );
    const pool = new Pool({ connectionString: String(u), max: 1 }),
      c = await pool.connect(),
      schema = "easygas_test_phone_migration_" + id().replaceAll("-", "");
    try {
      await c.query(`CREATE SCHEMA ${schema}`);
      await c.query(`SET search_path=${schema},pg_catalog`);
      await c.query(
        (await fs.readFile("database/bootstrap.sql", "utf8"))
          .replace(
            await fs.readFile(
              "database/migrations/083_phone_order_payments.sql",
              "utf8",
            ),
            "",
          )
          .replace("INSERT INTO schema_migrations(version) VALUES ('083');", "")
          .replaceAll("easygas_private", schema),
      );
      await c.query(
        "INSERT INTO branches(id,name,active) VALUES('preserved','Synthetic preserved branch',true)",
      );
      const before = (
        await c.query(
          "SELECT to_jsonb(b) row FROM branches b WHERE id='preserved'",
        )
      ).rows[0];
      const role = (await c.query("SELECT current_user name")).rows[0].name;
      const packet = (
        await fs.readFile(
          "docs/phone-order-payments/migration-083-reviewed.sql",
          "utf8",
        )
      )
        .replaceAll("easygas_private", schema)
        .replaceAll("'neondb'", "'" + u.pathname.slice(1) + "'")
        .replaceAll("'neondb_owner'", "'" + role + "'")
        .replaceAll("'easygas_demo_runtime'", "'easygas_server'");
      await c.query(packet);
      assert.deepEqual(
        (
          await c.query(
            "SELECT to_jsonb(b) row FROM branches b WHERE id='preserved'",
          )
        ).rows[0],
        before,
      );
      assert.equal(
        (await c.query("SELECT count(*)::int n FROM phone_order_payment_links"))
          .rows[0].n,
        0,
      );
      assert.equal(
        (
          await c.query(
            "SELECT count(*)::int n FROM schema_migrations WHERE version='083'",
          )
        ).rows[0].n,
        1,
      );
      await c.query(`GRANT USAGE ON SCHEMA ${schema} TO easygas_server`);
      await c.query("SET ROLE easygas_server");
      assert.equal(
        (
          await c.query(
            "SELECT has_schema_privilege(current_user,current_schema(),'CREATE') ddl,has_table_privilege(current_user,'phone_order_payment_links','DELETE') del",
          )
        ).rows[0].ddl,
        false,
      );
      await assert.rejects(
        () => c.query("DELETE FROM phone_order_payment_links"),
        /permission denied/,
      );
      await c.query("RESET ROLE");
    } finally {
      await c.query("ROLLBACK");
      await c.query("RESET ROLE");
      await c.query(`DROP SCHEMA IF EXISTS ${schema} CASCADE`);
      c.release();
      await pool.end();
    }
  },
);
