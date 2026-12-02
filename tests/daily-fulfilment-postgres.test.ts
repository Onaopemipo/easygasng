import {execFileSync} from "node:child_process";
import test from "node:test";
import assert from "node:assert/strict";
import { Pool } from "pg";
import { createDatabase } from "../apps/web/lib/db";
import { setup } from "./helpers/daily-delivery-fixture";
import { lagosDate } from "../packages/business-rules/src/dispatch-centre";
test(
  "DF29-PG: canonical queue and concurrent follow-ups on real PostgreSQL notify once without dispatching or completing orders",
  {
    skip:
      !process.env.EASYGAS_TEST_POSTGRES_URL &&
      "Explicit disposable PostgreSQL required",
  },
  async () => {
    const url = new URL(process.env.EASYGAS_TEST_POSTGRES_URL!);
    assert(["127.0.0.1", "localhost"].includes(url.hostname));
    assert(
      url.pathname.startsWith("/easygas_test") && !process.env.DATABASE_URL,
    );
    const adminUrl = new URL(url);
    adminUrl.pathname = "/postgres";
    const admin = new Pool({ connectionString: adminUrl.toString() }),
      name = "easygas_fulfilment_" + Date.now();
    await admin.query("CREATE DATABASE " + name);
    // The child deliberately receives a minimal environment. Carry the actual
    // disposable database role in its URL rather than relying on USER/PGUSER.
    if (!url.username) url.username = (await admin.query("SELECT current_user AS username")).rows[0].username;
    url.pathname = "/" + name;
    process.env.DATABASE_URL = url.toString();
    process.env.NODE_ENV = "test";
    const db = await createDatabase();
    try {
      const f = await setup(db);
      await f.start();
      const o = await f.make();
      await db.query("UPDATE orders SET delivery_date=$1 WHERE id=$2", [
        lagosDate(),
        o.id,
      ]);
      let view = await f.call("owner", "daily.fulfilment");
      assert(view.queue.find((x: any) => x.id === o.id).ready);
      assert.equal((await f.snapshot(o.id)).driver_id, null);
      await f.run("owner", "dispatch.assignToday", {
        orderId: o.id,
        runId: view.run.id,
        version: (await f.snapshot(o.id)).tracking_version,
      });
      await db.query(
        "UPDATE delivery_attempts SET created_at=now()-interval '11 minutes' WHERE order_id=$1",
        [o.id],
      );
      const results = await Promise.all([
        f.run("owner", "daily.followup", { branch: "lagos" }),
        f.run("owner", "daily.followup", { branch: "lagos" }),
      ]);
      assert.deepEqual(results.map((r) => r.created).sort(), [0, 1]);
      assert.equal(
        Number(
          (
            await db.query(
              "SELECT count(*) n FROM operational_incidents WHERE category='daily_unaccepted'",
            )
          ).rows[0].n,
        ),
        1,
      );
      assert.equal(
        Number(
          (
            await db.query(
              "SELECT count(*) n FROM notifications WHERE title='Delivery follow-up'",
            )
          ).rows[0].n,
        ),
        2,
      );
      assert.equal((await f.snapshot(o.id)).status, "assigned");
      assert.equal(Number((await f.summary()).committed_grams), 6000);
      const next=await f.make();await f.run("owner","dispatch.assignToday",{orderId:next.id,runId:view.run.id,version:(await f.snapshot(next.id)).tracking_version});await db.query("UPDATE delivery_attempts SET created_at=now()-interval '11 minutes' WHERE order_id=$1",[next.id]);
      const env={PATH:process.env.PATH!,HOME:process.env.HOME!,TMPDIR:process.env.TMPDIR||"/tmp",NODE_ENV:"test",DATABASE_URL:url.toString(),EASYGAS_BACKGROUND_JOBS:"false",EASYGAS_PAYSTACK_ENABLED:"false",EASYGAS_EMAIL_ENABLED:"false",EASYGAS_WHATSAPP_ENABLED:"false",EASYGAS_SMS_ENABLED:"false"};
      const output=execFileSync(process.execPath,["--import","tsx","scripts/worker.ts","--once"],{env,encoding:"utf8",timeout:60000});assert(output.includes('"status":"completed"'));
      assert.equal(Number((await db.query("SELECT count(*) n FROM operational_incidents WHERE category='daily_unaccepted'")).rows[0].n),2);assert.equal((await f.snapshot(next.id)).status,"assigned");assert.equal(Number((await f.summary()).supplied_grams),0);

    } finally {
      await db.close?.();
      await admin.query("DROP DATABASE " + name);
      await admin.end();
    }
  },
);
