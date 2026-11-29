import test from "node:test";
import assert from "node:assert/strict";
import { phonePaymentFixture } from "./helpers/phone-order-payment-fixture";
import { one } from "../apps/web/lib/db";
import { id } from "../apps/web/lib/auth";
import { requirePaidPhoneOrder } from "../apps/web/lib/phone-order-payment-state";
import { deliverTransactionalMail } from "../apps/web/lib/transactional-mail";
async function use(
  fn: (f: Awaited<ReturnType<typeof phonePaymentFixture>>) => Promise<void>,
) {
  const env = { ...process.env };
  let f: any;
  try {
    f = await phonePaymentFixture();
    await fn(f);
  } finally {
    await f?.db.close?.();
    process.env = env;
  }
}
test("SEAM-JOURNEY: first-time phone customer completes scoped profile/address, pays, is confirmed once and receives tanker refill with photo before reconciliation/trip end", () =>
  use(async (f) => {
    const trip = await f.start();
    const p = await f.makePhone(true);
    assert.equal(p.o.order_source, "PHONE_ASSISTED");
    assert.equal(p.o.payment_method, "card");
    assert.equal(p.o.status, "placed");
    const sessions = Number(
      (await one(f.db, "SELECT count(*) n FROM sessions"))!.n,
    );
    await assert.rejects(() => f.assign(p.o), /transition|profile|payment/i);
    const view = await f.http("view", { linkId: p.linkId, token: p.token });
    assert.equal(view.status, 200);
    assert.match(view.headers.get("set-cookie")!, /HttpOnly/i);
    assert.doesNotMatch(view.headers.get("set-cookie")!, /easygas_session=/);
    assert.equal(view.body.firstTime, true);
    assert.equal(
      (await f.http("quote", { linkId: p.linkId, requestKey: id() })).status,
      409,
    );
    assert.equal((await f.confirm(p)).status, 200);
    const before = await f.snapshot(p.o.id);
    assert.equal(before.status, "placed");
    assert.equal(before.payment_status, "unpaid");
    const payment = await f.pay(p);
    assert.equal(payment.v.body.status, "paid");
    assert.equal(f.initialized(), 1);
    assert.match(f.callback(), /\/phone-order\?link=/);
    assert(!f.callback().includes(p.token));
    await f.http("initialize", payment.init);
    await f.http("verify", { linkId: p.linkId, intentId: payment.q.body.id });
    const paid = await f.snapshot(p.o.id);
    assert.equal(paid.status, "accepted");
    assert.equal(paid.payment_status, "verified");
    assert.equal(f.initialized(), 1);
    assert.equal(
      Number(
        (await one(
          f.db,
          "SELECT count(*) n FROM verified_payments WHERE order_id=$1",
          [p.o.id],
        ))!.n,
      ),
      1,
    );
    assert.equal(
      Number((await one(f.db, "SELECT count(*) n FROM sessions"))!.n),
      sessions,
    );
    assert.equal(
      (await one(f.db, "SELECT provisional,verified FROM users WHERE id=$1", [
        p.o.customer_id,
      ]))!.provisional,
      true,
    );
    await f.db.query(
      "UPDATE phone_order_payment_links SET expires_at=now()-interval '1 second' WHERE id=$1",
      [p.linkId],
    );
    await f.call("owner", "delivery.coverage.confirm", {
      orderId: p.o.id,
      reason:
        "Synthetic actual address confirmed against approved delivery coverage",
    });
    await f.run("dispatcher", "dispatch.assign", {
      orderId: p.o.id,
      driverId: f.actors.driver.id,
      version: (await f.snapshot(p.o.id)).tracking_version,
      prepare: true,
      reason: "Dispatcher selected driver in reviewed synthetic assignment",
    });
    await f.ack(p.o);
    const load = await f.run("inventory", "bulk.load.issue", {
      tripId: trip.id,
      meterId: f.meter.id,
      grams: 10000,
      meterReadingGrams: 100000,
      orderIds: [p.o.id],
      reason: "Synthetic actual tanker load issued",
    });
    await f.run("driver", "bulk.load.acknowledge", {
      loadId: load.id,
      version: 1,
      returnGrams: 10000,
      meterReadingGrams: 100000,
      reason: "Synthetic driver independently acknowledges mass",
    });
    const ready = (await f.call("driver", "orders", { active: "1" })).find(
      (o: any) => o.id === p.o.id,
    );
    const departure = {
      orderId: p.o.id,
      version: ready.tracking_version,
      manifest: ready.manifest,
      loadConfirmed: true,
      operationKey: id(),
    };
    await assert.rejects(
      () =>
        f.call("driver", "driver.depart", {
          ...departure,
          loadConfirmed: false,
        }),
      /true|literal|Invalid/i,
    );
    const departed = await f.call("driver", "driver.depart", departure);
    assert.equal(departed.status, "out_for_delivery");
    assert.deepEqual(await f.call("driver", "driver.depart", departure), {
      ...departed,
      replayed: true,
    });
    await f.run("driver", "delivery.arrived", {
      orderId: p.o.id,
      version: (await f.snapshot(p.o.id)).tracking_version,
      reason: "Synthetic arrival at confirmed doorstep",
    });
    await f.run("driver", "bulk.dispense", {
      loadId: load.id,
      version: 2,
      orderId: p.o.id,
      meterReadingGrams: 106000,
      reason: "Synthetic requested6000g supplied at doorstep",
    });
    await f.proof(p.o);
    await f.run("driver", "driver.complete", {
      orderId: p.o.id,
      version: Number((await f.snapshot(p.o.id)).tracking_version),
      handover: true,
    });
    assert.equal((await f.snapshot(p.o.id)).status, "delivered");
    assert.equal(
      Number(
        (await one(f.db, "SELECT count(*) n FROM cylinder_inspections"))!.n,
      ),
      0,
    );
    await f.run("driver", "bulk.return.declare", {
      loadId: load.id,
      version: 3,
      returnGrams: 4000,
      reason: "Synthetic actual measured tank remainder",
    });
    await f.run("inventory", "bulk.return.receive", {
      loadId: load.id,
      version: 4,
      returnGrams: 4000,
      reason: "Synthetic independent exact remainder receipt",
    });
    await f.end();
    assert.equal(await f.trip(), undefined);
  }));

test("SEAM-DEPART-GUARDS: atomic load/departure rejects missing acceptance, foreign actor, stale manifest and post-pickup failure without partial state", () =>
  use(async (f) => {
    const o = await f.assigned();
    await f.call("driver", "driver.restrict", {});
    const current = () =>
      f
        .call("driver", "orders", { active: "1" })
        .then((os: any[]) => os.find((x) => x.id === o.id));
    let view = await current();
    const input = () => ({
      orderId: o.id,
      version: view.tracking_version,
      manifest: view.manifest,
      loadConfirmed: true,
      operationKey: id(),
    });
    await assert.rejects(
      () => f.call("driver", "driver.depart", input()),
      /accept|acknowledge/i,
    );
    await assert.rejects(
      () => f.call("customer", "driver.depart", input()),
      (e) => [403, 404].includes((e as any).status),
    );
    await f.ack(o);
    view = await current();
    await assert.rejects(
      () =>
        f.call("driver", "driver.depart", {
          ...input(),
          manifest: { items: [], gas: [], serials: [] },
        }),
      /load.*changed/i,
    );
    await assert.rejects(
      () => f.call("driver", "driver.depart", { ...input(), version: 0 }),
      /changed|Refresh/i,
    );
    // Inject a fixture-only failure after pickup, during the final status write; all evidence must roll back.
    await f.db.exec(
      "CREATE FUNCTION synthetic_depart_fail() RETURNS trigger LANGUAGE plpgsql AS $$ BEGIN IF NEW.status='out_for_delivery' THEN RAISE EXCEPTION 'synthetic final status failure'; END IF; RETURN NEW; END $$; CREATE TRIGGER synthetic_depart_fail BEFORE UPDATE ON orders FOR EACH ROW EXECUTE FUNCTION synthetic_depart_fail()",
    );
    const before = await current();
    await assert.rejects(
      () => f.call("driver", "driver.depart", input()),
      /synthetic final status failure/i,
    );
    const after = await current();
    assert.equal(after.attempt.state, before.attempt.state);
    assert.equal(after.tracking_version, before.tracking_version);
    assert.equal(after.status, "assigned");
    await f.db.exec(
      "DROP TRIGGER synthetic_depart_fail ON orders; DROP FUNCTION synthetic_depart_fail()",
    );
    assert.equal(
      (await f.call("driver", "driver.depart", input())).status,
      "out_for_delivery",
    );
  }));
test("SEAM-REPEAT: owned terminal order gives fresh editable draft without old money or payment authority; active, foreign and staff requests are denied", () =>
  use(async (f) => {
    const o = await f.make(true);
    await assert.rejects(
      () => f.call("customer", "account.repeat-order", { orderId: o.id }),
      /still active/i,
    );
    await f.db.query("UPDATE orders SET status='cancelled' WHERE id=$1", [
      o.id,
    ]);
    const before = (await f.db.query("SELECT count(*) n FROM orders")).rows[0]
      .n;
    const d = await f.call("customer", "account.repeat-order", {
      orderId: o.id,
    });
    assert.deepEqual(d.lines, [{ kg: 6, capacityKg: 6 }]);
    assert.equal(d.customerId, f.actors.customer.id);
    assert.equal(d.date, "");
    assert.equal(d.window, "");
    assert(
      !JSON.stringify(d).match(
        /total_kobo|delivery_code|payment_intent|idempotencyKey|wallet/,
      ),
    );
    assert.equal(
      (await f.db.query("SELECT count(*) n FROM orders")).rows[0].n,
      before,
    );
    await assert.rejects(
      () => f.call("owner", "account.repeat-order", { orderId: o.id }),
      (e) => (e as any).status === 403,
    );
    await f.db.query("UPDATE orders SET customer_id=$1 WHERE id=$2", [
      f.actors.owner.id,
      o.id,
    ]);
    await assert.rejects(
      () => f.call("customer", "account.repeat-order", { orderId: o.id }),
      (e) => (e as any).status === 404,
    );
  }));

test("SEAM-DISPATCH: a paid placed order opens ready choices, explicit assignment prepares once, failed address check rolls everything back and versioned confirmation is retry-safe", () =>
  use(async (f) => {
    await f.start();
    const o = await f.make(true);
    const initial = await f.snapshot(o.id);
    const request = {
      orderId: o.id,
      driverId: f.actors.driver.id,
      version: initial.tracking_version,
      prepare: true,
      reason: "Dispatcher chose this available driver",
      operationKey: id(),
    };
    await assert.rejects(
      () => f.call("dispatcher", "dispatch.assign", request),
      /address|coverage|review/i,
    );
    assert.equal((await f.snapshot(o.id)).status, "placed");
    assert.equal(
      (await f.snapshot(o.id)).tracking_version,
      initial.tracking_version,
    );
    const area = await one(
      f.db,
      "SELECT version FROM delivery_locations WHERE id=$1",
      [initial.location_id],
    );
    const confirmation = {
      orderId: o.id,
      locationVersion: Number(area!.version),
      reason: "Dispatcher reviewed actual fixture street and current coverage",
      operationKey: id(),
    };
    await assert.rejects(
      () =>
        f.call("owner", "delivery.coverage.confirm", {
          ...confirmation,
          locationVersion: Number(area!.version) + 1,
        }),
      /coverage changed/i,
    );
    await f.call("owner", "delivery.coverage.confirm", confirmation);
    await f.call("owner", "delivery.coverage.confirm", confirmation);
    const choices = await f.call("dispatcher", "dispatch.candidates", {
      orderId: o.id,
    });
    assert.equal(choices.orderReadiness.ready, true);
    assert(
      choices.candidates.some(
        (d: any) =>
          d.driverId === f.actors.driver.id || d.id === f.actors.driver.id,
      ),
    );
    const r = await f.call("dispatcher", "dispatch.assign", request);
    assert.equal((await f.snapshot(o.id)).status, "assigned");
    assert.equal(
      (await f.call("dispatcher", "dispatch.assign", request)).replayed,
      true,
    );
    assert.equal(
      Number(
        (await one(
          f.db,
          "SELECT count(*) n FROM delivery_attempts WHERE order_id=$1",
          [o.id],
        ))!.n,
      ),
      1,
    );
  }));

test("SEAM-LINK-REUSE: reopening an existing private payment link retains recipient-specific sharing actions and does not create another capability",()=>use(async f=>{
 const p=await f.makePhone(false),reopened=await f.call('owner','order.phone.payment.create',{orderId:p.o.id});
 assert.equal(reopened.url,p.o.paymentLink.url);assert.deepEqual(reopened.recipient,p.o.paymentLink.recipient);
 assert.equal(reopened.recipient.phone,p.o.address.phone);assert.equal(Number((await one(f.db,'SELECT count(*) n FROM phone_order_payment_links WHERE order_id=$1',[p.o.id]))!.n),1);
}));
