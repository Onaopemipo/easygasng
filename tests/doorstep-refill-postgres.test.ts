import test from "node:test";
import assert from "node:assert/strict";
import { Pool } from "pg";
import { type DB, one } from "../apps/web/lib/db";
import { id } from "../apps/web/lib/auth";
import { dispatchJourneyFixture } from "./helpers/dispatch-journey-fixture";
const enabled =
  process.env.EASYGAS_ENABLE_LOCAL_PG_TESTS === "yes" &&
  !!process.env.EASYGAS_TEST_POSTGRES_URL;
test(
  "DRF-PG: independent incoming orders cannot oversell the last acknowledged tanker buffer",
  { skip: enabled ? false : "Explicit disposable PostgreSQL required" },
  async () => {
    const url = new URL(process.env.EASYGAS_TEST_POSTGRES_URL!);
    assert(
      ["127.0.0.1", "localhost"].includes(url.hostname) &&
        url.pathname.startsWith("/easygas_test") &&
        !process.env.DATABASE_URL,
    );
    const schema = "easygas_test_visit_" + id().replaceAll("-", ""),
      admin = new Pool({ connectionString: String(url), max: 1 });
    await admin.query(`CREATE SCHEMA ${schema}`);
    const pool = new Pool({
      connectionString: String(url),
      max: 4,
      options: `-c search_path=${schema},pg_catalog -c statement_timeout=15000 -c lock_timeout=5000`,
    });
    const db: DB = {
      query: (q, p) => pool.query(q, p),
      exec: (q) => pool.query(q),
      transaction: async (fn) => {
        const c = await pool.connect();
        try {
          await c.query("BEGIN");
          const r = await fn({
            query: (q, p) => c.query(q, p),
            exec: (q) => c.query(q),
          });
          await c.query("COMMIT");
          return r;
        } catch (e) {
          await c.query("ROLLBACK");
          throw e;
        } finally {
          c.release();
        }
      },
    };
    const env = { ...process.env };
    try {
      const f = await dispatchJourneyFixture(db),
        trip = await f.start();
      await db.exec(
        "UPDATE gas_stock SET grams=10000,reserved_grams=0 WHERE branch_id='lagos'",
      );
      const load = await f.run("inventory", "bulk.load.issue", {
        tripId: trip.id,
        meterId: f.meter.id,
        grams: 10000,
        meterReadingGrams: 100000,
        orderIds: [],
        reason: "Synthetic tanker loaded before concurrent calls",
      });
      await f.run("driver", "bulk.load.acknowledge", {
        loadId: load.id,
        version: 1,
        returnGrams: 10000,
        meterReadingGrams: 100000,
        reason: "Synthetic independently acknowledged tank mass",
      });
      const results = await Promise.allSettled([
        f.make(true, "cash_on_delivery"),
        f.make(true, "cash_on_delivery"),
      ]);
      assert.equal(results.filter((r) => r.status === "fulfilled").length, 1);
      assert.equal(results.filter((r) => r.status === "rejected").length, 1);
      const tank = await one(db, "SELECT * FROM bulk_lpg_loads WHERE id=$1", [
        load.id,
      ]);
      assert.equal(Number(tank!.buffer_grams), 4000);
      assert.equal(
        (await db.query("SELECT * FROM bulk_lpg_allocations")).rows.length,
        1,
      );
      const stock = await one(
        db,
        "SELECT * FROM gas_stock WHERE branch_id='lagos'",
      );
      assert.equal(Number(stock!.grams), 10000);
      assert.equal(Number(stock!.reserved_grams), 10000);
    } finally {
      process.env = env;
      await pool.end();
      await admin.query(`DROP SCHEMA ${schema} CASCADE`);
      await admin.end();
    }
  },
);
