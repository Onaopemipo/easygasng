import test from "node:test";
import assert from "node:assert/strict";
import { Pool } from "pg";
import { migrate, one, type DB } from "../apps/web/lib/db";
import { id, actor } from "../apps/web/lib/auth";
import { paymentRecoveryFixture } from "./helpers/payment-recovery-fixture";
import { recoverProviderRefund } from "../apps/web/lib/payments/refunds";
import { settlementAction } from "../apps/web/lib/payments/settlements";
const enabled =
  process.env.EASYGAS_ENABLE_LOCAL_PG_TESTS === "yes" &&
  !!process.env.EASYGAS_TEST_POSTGRES_URL;
test(
  "LOCAL02-PG: separate connections serialize refund recovery and payout allocation; a failed final commit rolls back every financial effect",
  { skip: enabled ? false : "Disposable PostgreSQL not enabled" },
  async () => {
    const url = new URL(process.env.EASYGAS_TEST_POSTGRES_URL!);
    assert(["127.0.0.1", "localhost"].includes(url.hostname));
    assert(url.pathname.startsWith("/easygas_test"));
    assert(!process.env.DATABASE_URL);
    const schema = "easygas_test_local02_" + id().replaceAll("-", "");
    const admin = new Pool({ connectionString: String(url), max: 1 });
    await admin.query(`CREATE SCHEMA ${schema}`);
    const pool = new Pool({
      connectionString: String(url),
      max: 8,
      options: `-c search_path=${schema},pg_catalog -c statement_timeout=15000 -c lock_timeout=5000`,
    });
    let fail = false;
    const db: DB = {
      query: (q, p) => pool.query(q, p),
      exec: (q) => pool.query(q),
      transaction: async (fn) => {
        const c = await pool.connect();
        try {
          await c.query("BEGIN");
          const r = await fn({
            query: async (q, p) => {
              if (fail && q.startsWith("UPDATE credit_requests SET status=")) {
                fail = false;
                throw new Error("Injected final refund transaction failure");
              }
              return c.query(q, p);
            },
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
    try {
      const f = await paymentRecoveryFixture(db);
      const c = await f.request();
      await f.approve(c.id);
      const leg = (await one(db, "SELECT * FROM payment_refunds"))!;
      let creates = 0;
      const provider: any = {
        environment: "test",
        findRefund: async () => null,
        createRefund: async (d: any) => {
          creates++;
          return {
            id: "12001",
            reference: d.reference,
            transactionId: "9001",
            amountKobo: d.amountKobo,
            currency: "NGN",
            environment: "test",
            state: "processed",
          };
        },
      };
      fail = true;
      await assert.rejects(
        () => recoverProviderRefund(db, leg.id, provider),
        /Injected/,
      );
      assert.equal(
        (await one(db, "SELECT status FROM credit_requests WHERE id=$1", [
          c.id,
        ]))!.status,
        "pending",
      );
      assert.equal(
        (await one(db, "SELECT state FROM payment_refunds WHERE id=$1", [
          leg.id,
        ]))!.state,
        "checking",
      );
      // Simulate process restart after the durable lease expires; confirm by the original reference, never issue a second refund.
      await db.query(
        "UPDATE payment_refunds SET lease_until=now()-interval '1 second' WHERE id=$1",
        [leg.id],
      );
      provider.findRefund = async () => ({
        id: "12001",
        reference: leg.reference,
        transactionId: "9001",
        amountKobo: Number(leg.amount_kobo),
        currency: "NGN",
        environment: "test",
        state: "processed",
      });
      const results = await Promise.all(
        [1, 2, 3, 4].map(() => recoverProviderRefund(db, leg.id, provider)),
      );
      assert(results.some((x) => x.status === "processed"));
      assert.equal(creates, 1);
      assert.equal(
        (await one(db, "SELECT status FROM credit_requests WHERE id=$1", [
          c.id,
        ]))!.status,
        "approved",
      );
      assert.equal(
        Number(
          (await one(
            db,
            "SELECT count(*) n FROM notifications WHERE title='Provider refund confirmed'",
          ))!.n,
        ),
        1,
      );
      assert.equal(
        Number((await one(db, "SELECT count(*) n FROM wallet_entries"))!.n),
        0,
      );
      const user = await actor(db, f.actors.owner.token),
        posting = (await one(db, "SELECT * FROM payment_postings"))!;
      const payload = {
        branchId: "lagos",
        providerReference: "PG-PAYOUT-001",
        bankReference: "PG-RECEIPT-001",
        bankAmountKobo: Number(posting.gross_kobo) - 500,
        postingIds: [posting.id],
        adjustmentKobo: 0,
        adjustmentReason:
          "Synthetic statement reconciliation concurrency acceptance",
        requestKey: id(),
      };
      const settled = await Promise.allSettled(
        [1, 2, 3].map(() =>
          db.transaction((tx) =>
            settlementAction(tx, "finance.settlement.review", user, {
              ...payload,
              requestKey: id(),
            }),
          ),
        ),
      );
      assert.equal(settled.filter((r) => r.status === "fulfilled").length, 1);
      assert.equal(
        Number(
          (await one(db, "SELECT count(*) n FROM payment_settlement_items"))!.n,
        ),
        1,
      );
      // A real unprivileged identity has schema visibility but no table authority.
      const role = "eg_noaccess_" + id().replaceAll("-", "");
      await admin.query(`CREATE ROLE ${role} NOLOGIN`);
      await admin.query(`GRANT USAGE ON SCHEMA ${schema} TO ${role}`);
      const client = await pool.connect();
      try {
        for (const table of [
          "payment_refunds",
          "payment_refund_observations",
          "payment_settlement_reviews",
          "payment_settlement_items",
        ]) {
          const policy = await admin.query(
            "SELECT relrowsecurity,relforcerowsecurity FROM pg_class WHERE oid=$1::regclass",
            [schema + "." + table],
          );
          assert.equal(policy.rows[0].relrowsecurity, true);
          assert.equal(policy.rows[0].relforcerowsecurity, true);
          await client.query("BEGIN");
          await client.query(`SET LOCAL ROLE ${role}`);
          await assert.rejects(
            () => client.query(`SELECT * FROM ${table}`),
            (e: any) => e.code === "42501",
          );
          await client.query("ROLLBACK");
        }
      } finally {
        client.release();
        await admin.query(`REVOKE USAGE ON SCHEMA ${schema} FROM ${role}`);
        await admin.query(`DROP ROLE ${role}`);
      }
    } finally {
      await pool.end();
      await admin.query(`DROP SCHEMA ${schema} CASCADE`);
      await admin.end();
    }
  },
);
