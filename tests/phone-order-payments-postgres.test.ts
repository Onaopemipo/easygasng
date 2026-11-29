import { readFile } from "node:fs/promises";
import test from "node:test";
import assert from "node:assert/strict";
import { Pool } from "pg";
import { type DB, one } from "../apps/web/lib/db";
import { id } from "../apps/web/lib/auth";
import { phonePaymentFixture } from "./helpers/phone-order-payment-fixture";
const enabled =
  process.env.EASYGAS_ENABLE_LOCAL_PG_TESTS === "yes" &&
  !!process.env.EASYGAS_TEST_POSTGRES_URL;
test(
  "PPAY-PG: restricted server role honours forced RLS/minimum grants and independent retries initialize, confirm and post a phone payment once",
  { skip: enabled ? false : "Explicit disposable PostgreSQL required" },
  async () => {
    const url = new URL(process.env.EASYGAS_TEST_POSTGRES_URL!);
    assert(
      ["127.0.0.1", "localhost"].includes(url.hostname) &&
        url.pathname.startsWith("/easygas_test") &&
        !process.env.DATABASE_URL,
    );
    const schema = "easygas_test_phone_" + id().replaceAll("-", ""),
      admin = new Pool({ connectionString: String(url), max: 1 });
    await admin.query(`CREATE SCHEMA ${schema}`);
    const pool = new Pool({
      connectionString: String(url),
      max: 4,
      options: `-c search_path=${schema},pg_catalog -c statement_timeout=15000 -c lock_timeout=5000`,
    });
    let restricted = false;
    const transaction = async <T>(fn: (tx: any) => Promise<T>): Promise<T> => {
      const c = await pool.connect();
      try {
        await c.query("BEGIN");
        if (restricted) await c.query("SET LOCAL ROLE easygas_server");
        const r = await fn({
          query: (q: string, p: any[]) => c.query(q, p),
          exec: (q: string) => c.query(q),
        });
        await c.query("COMMIT");
        return r;
      } catch (e) {
        await c.query("ROLLBACK");
        throw e;
      } finally {
        c.release();
      }
    };
    const db: DB = {
      query: (q, p) =>
        restricted ? transaction((tx) => tx.query(q, p)) : pool.query(q, p),
      exec: (q) =>
        restricted ? transaction((tx) => tx.exec(q)) : pool.query(q),
      transaction,
    };
    const env = { ...process.env };
    try {
      await db.exec(
        (await readFile("database/bootstrap.sql", "utf8")).replaceAll(
          "easygas_private",
          schema,
        ),
      );
      const f = await phonePaymentFixture(db);
      await pool.query(`GRANT USAGE ON SCHEMA ${schema} TO easygas_server`);
      restricted = true;
      const security = await one(
        db,
        "SELECT current_user,has_schema_privilege(current_user,current_schema(),'CREATE') AS ddl,(SELECT relrowsecurity AND relforcerowsecurity FROM pg_class WHERE oid='phone_order_payment_links'::regclass) AS forced,(has_table_privilege(current_user,'phone_order_payment_links','SELECT') AND has_table_privilege(current_user,'phone_order_payment_links','INSERT') AND has_table_privilege(current_user,'phone_order_payment_links','UPDATE')) AS permitted,has_table_privilege(current_user,'phone_order_payment_links','DELETE') AS can_delete",
      );
      assert.equal(security!.current_user, "easygas_server");
      assert.equal(security!.ddl, false);
      assert.equal(security!.forced, true);
      assert.equal(security!.permitted, true);
      assert.equal(security!.can_delete, false);
      const p = await f.makePhone(true);
      await f.http("view", { linkId: p.linkId, token: p.token });
      assert.equal((await f.confirm(p)).status, 200);
      const request = { linkId: p.linkId, requestKey: id() },
        quotes = await Promise.all([
          f.http("quote", request),
          f.http("quote", request),
        ]);
      assert(quotes.every((q) => q.status === 200));
      assert.equal(quotes[0].body.id, quotes[1].body.id);
      const q = quotes[0].body;
      const init = {
        linkId: p.linkId,
        intentId: q.id,
        acceptedGrossKobo: q.quote.grossKobo,
        acceptedPolicyVersion: q.quote.gatewayPolicyVersion,
      };
      const starts = await Promise.all([
        f.http("initialize", init),
        f.http("initialize", init),
      ]);
      assert(starts.every((r) => r.status === 200));
      assert.equal(f.initialized(), 1);
      const checked = await Promise.all([
        f.http("verify", { linkId: p.linkId, intentId: q.id }),
        f.http("verify", { linkId: p.linkId, intentId: q.id }),
      ]);
      assert(
        checked.every((r) => r.status === 200 && r.body.status === "paid"),
      );
      assert.equal(
        Number(
          (await one(
            db,
            "SELECT count(*) n FROM payment_postings WHERE intent_id=$1",
            [q.id],
          ))!.n,
        ),
        1,
      );
      assert.equal(
        Number(
          (await one(
            db,
            "SELECT count(*) n FROM verified_payments WHERE order_id=$1",
            [p.o.id],
          ))!.n,
        ),
        1,
      );
      assert.equal(
        Number(
          (await one(
            db,
            "SELECT count(*) n FROM audit_events WHERE target=$1 AND action='phone_order.payment_confirmed'",
            [p.o.id],
          ))!.n,
        ),
        1,
      );
    } finally {
      process.env = env;
      await pool.end();
      await admin.query(`DROP SCHEMA ${schema} CASCADE`);
      await admin.end();
    }
  },
);
