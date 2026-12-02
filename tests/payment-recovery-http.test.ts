import test from "node:test";
import assert from "node:assert/strict";
import { NextRequest } from "next/server";
import { paymentRecoveryFixture } from "./helpers/payment-recovery-fixture";
import { localSchemaRevision, one } from "../apps/web/lib/db";
import { id, hashPassword, issueSession } from "../apps/web/lib/auth";
import { GET, POST } from "../apps/web/app/api/[action]/route";
test("LOCAL02-HTTP: real routes enforce GET-only scoped finance reads, POST-only reviews and refund privilege checks before provider access", async () => {
  const f = await paymentRecoveryFixture();
  const g = globalThis as any;
  const old = {
    db: g.easygasDb,
    version: g.easygasLocalVersion,
    origin: process.env.APP_URL,
    jobs: process.env.EASYGAS_BACKGROUND_JOBS,
    refund: process.env.EASYGAS_PAYSTACK_REFUNDS_ENABLED,
  };
  g.easygasDb = Promise.resolve(f.db);
  g.easygasLocalVersion = localSchemaRevision;
  process.env.APP_URL = "http://127.0.0.1:3003";
  process.env.EASYGAS_BACKGROUND_JOBS = "false";
  process.env.EASYGAS_PAYSTACK_REFUNDS_ENABLED = "false";
  const get = (action: string, token?: string, query = "") =>
    GET(
      new NextRequest("http://127.0.0.1:3003/api/" + action + query, {
        headers: token ? { authorization: "Bearer " + token } : {},
      }),
      { params: Promise.resolve({ action }) },
    );
  const post = (action: string, body: any, token: string) =>
    POST(
      new NextRequest("http://127.0.0.1:3003/api/" + action, {
        method: "POST",
        headers: {
          "content-type": "application/json",
          origin: "http://127.0.0.1:3003",
          authorization: "Bearer " + token,
        },
        body: JSON.stringify(body),
      }),
      { params: Promise.resolve({ action }) },
    );
  try {
    const query =
      "?" +
      new URLSearchParams({
        from: new Date(Date.now() - 86400000).toISOString(),
        to: new Date(Date.now() + 86400000).toISOString(),
        limit: "1",
      });
    assert.equal((await get("finance.paystack", undefined, query)).status, 401);
    assert.equal(
      (await get("finance.paystack", f.actors.customer.token, query)).status,
      403,
    );
    const report = await get("finance.paystack", f.actors.owner.token, query);
    assert.equal(report.status, 200);
    assert.equal((await report.json()).rows.length, 1);
    assert.equal(
      (await post("finance.paystack", {}, f.actors.owner.token)).status,
      405,
    );
    assert.equal(
      (await get("finance.settlement.review", f.actors.owner.token)).status,
      405,
    );
    assert.equal(
      (
        await get(
          "finance.settlements",
          f.actors.owner.token,
          "?branchId=lagos&limit=1",
        )
      ).status,
      200,
    );
    const request = await f.request();
    await f.approve(request.id);
    const r = (await one(f.db, "SELECT id FROM payment_refunds"))!;
    assert.equal(
      (
        await post(
          "payment.refund.check",
          { id: r.id },
          f.actors.customer.token,
        )
      ).status,
      403,
    );
    assert.equal(
      (await post("payment.refund.check", { id: r.id }, f.actors.owner.token))
        .status,
      503,
    );
    await f.db.query(
      "INSERT INTO staff_privilege_overrides(user_id,privilege,effect,changed_by,role_at_change,branch_at_change) VALUES($1,'finance.manage','deny',$1,'owner','lagos')",
      [f.actors.owner.id],
    );
    const denied = await post(
      "payment.refund.check",
      { id: r.id },
      f.actors.owner.token,
    );
    assert.equal(denied.status, 403);
    assert.equal((await denied.json()).code, "PRIVILEGE_REVOKED");
    const finance = id();
    await f.db.query(
      "INSERT INTO branches(id,name) VALUES('local02-other','Other fixture branch')",
    );
    await f.db.query(
      "INSERT INTO users(id,name,email,password_hash,role,branch_id) VALUES($1,'Fixture finance',$2,$3,'finance','local02-other')",
      [
        finance,
        finance + "@example.test",
        hashPassword("Local-fixture-only-123!"),
      ],
    );
    const token = await issueSession(f.db, finance);
    await f.db.query("UPDATE sessions SET verified_at=now() WHERE user_id=$1", [
      finance,
    ]);
    assert.equal(
      (await get("finance.settlements", token, "?branchId=lagos")).status,
      403,
    );
    assert.equal(
      (await post("payment.refund.check", { id: r.id }, token)).status,
      403,
    );
    assert.equal(
      (await one(f.db, "SELECT state FROM payment_refunds WHERE id=$1", [
        r.id,
      ]))!.state,
      "approved",
    );
    assert.equal(
      Number((await one(f.db, "SELECT count(*) n FROM wallet_entries"))!.n),
      0,
    );
  } finally {
    g.easygasDb = old.db;
    g.easygasLocalVersion = old.version;
    for (const [k, v] of Object.entries({
      APP_URL: old.origin,
      EASYGAS_BACKGROUND_JOBS: old.jobs,
      EASYGAS_PAYSTACK_REFUNDS_ENABLED: old.refund,
    })) {
      if (v === undefined) delete process.env[k];
      else process.env[k] = v;
    }
    await f.db.close?.();
  }
});
