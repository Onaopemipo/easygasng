import test from "node:test";
import assert from "node:assert/strict";
import { fixture } from "./helpers/order-tracking-fixture";
import { phonePaymentFixture } from "./helpers/phone-order-payment-fixture";
import { id } from "../apps/web/lib/auth";
import {
  deliveryAddressKey,
  confirmedDeliveryPin,
  parseDeliveryPoint,
} from "../packages/business-rules/src/delivery-pin";
import { checkoutDelivery } from "../packages/business-rules/src/checkout-delivery";
const street = "12 Synthetic Street",
  zone = "Lekki",
  pin = (address = street) => ({
    latitude: 6.45,
    longitude: 3.46,
    confirmed: true as const,
    addressKey: deliveryAddressKey(address, zone),
  });
test("SEAM-PIN-DATA: full-map/manual parsing validates finite coordinates, confirmation binds to address and saved checkout reuses only a matching pin", () => {
  for (const value of [
    "6.45, 3.46",
    "https://www.google.com/maps?q=6.45,3.46",
    "https://maps.apple.com/?ll=6.45,3.46",
    "https://www.openstreetmap.org/?mlat=6.45&mlon=3.46",
  ])
    assert.deepEqual(parseDeliveryPoint(value), {
      latitude: 6.45,
      longitude: 3.46,
    });
  for (const value of [
    "NaN,3",
    "91,3",
    "https://evil.test/?q=6.45,3.46",
    "https://maps.app.goo.gl/not-resolved",
    "https://www.google.com.evil.test/?q=6.45,3.46",
  ])
    assert.equal(parseDeliveryPoint(value), null);
  assert.ok(confirmedDeliveryPin(pin(), street, zone));
  assert.equal(confirmedDeliveryPin(pin(), "Other Address", zone), null);
  assert.equal(
    confirmedDeliveryPin({ ...pin(), confirmed: false }, street, zone),
    null,
  );
  const a: any = {
    id: "a",
    label: "Home",
    street,
    zone,
    phone: "08012345678",
    details: { deliveryPin: pin() },
  };
  assert.deepEqual(
    checkoutDelivery({ user: { id: "c" } }, a).deliveryPin,
    pin(),
  );
  assert.equal(
    checkoutDelivery(
      { user: { id: "c" } },
      { ...a, street: "A changed street" },
    ).deliveryPin,
    undefined,
  );
});
test("SEAM-PIN-CHECKOUT: real customer checkout saves directions and owned reusable address, rejects mismatched pin without reserving stock, and preserves legacy missing-pin behaviour", async () => {
  const f = await fixture();
  try {
    const input = {
      items: [{ productId: "hose", quantity: 1 }],
      address: {
        name: "Synthetic customer",
        phone: "08012345678",
        street,
        zone,
        deliveryPin: pin(),
      },
      date: new Date(Date.now() + 3 * 86400000).toISOString().slice(0, 10),
      window: "14:00–18:00",
      paymentMethod: "cash_on_delivery",
      idempotencyKey: id(),
    };
    const before = await f.db.query(
      "SELECT reserved FROM inventory WHERE product_id='hose' AND branch_id='lagos'",
    );
    await assert.rejects(
      () =>
        f.call("customer", "checkout", {
          ...input,
          address: { ...input.address, street: "A different street" },
        }),
      /Confirm the map pin/,
    );
    assert.deepEqual(
      (
        await f.db.query(
          "SELECT reserved FROM inventory WHERE product_id='hose' AND branch_id='lagos'",
        )
      ).rows,
      before.rows,
    );
    const made = await f.call("customer", "checkout", input);
    for (const status of ["accepted", "preparing", "assigned"])
      await f.transition(made, status);
    const current = (
      await f.call("driver", "orders", { active: "1", id: made.id })
    )[0];
    assert.deepEqual(current.destination, { latitude: 6.45, longitude: 3.46 });
    const dest = (
      await f.db.query(
        "SELECT * FROM dispatch_destinations WHERE order_id=$1",
        [made.id],
      )
    ).rows;
    assert.equal(dest.length, 1);
    assert.equal(dest[0].confirmed_by, f.actors.customer.id);
    await f.call("customer", "checkout", input);
    assert.equal(
      (
        await f.db.query(
          "SELECT id FROM dispatch_destinations WHERE order_id=$1",
          [made.id],
        )
      ).rows.length,
      1,
    );
    const offer = await f.call("customer", "account.checkout-details", {
      orderId: made.id,
    });
    await f.call("customer", "account.checkout-details", {
      orderId: made.id,
      save: { phone: true, address: true, version: offer.version },
    });
    const profile = await f.call("customer", "account.profile");
    assert.deepEqual(profile.addresses[0].details.deliveryPin, pin());
    await assert.rejects(() =>
      f.call("commercial", "account.checkout-details", { orderId: made.id }),
    );
    await f.db.query(
      "UPDATE orders SET address=jsonb_set(address,'{street}','\"Changed private street\"') WHERE id=$1",
      [made.id],
    );
    assert.equal(
      (await f.call("driver", "orders", { active: "1", id: made.id }))[0]
        .destination,
      undefined,
    );
    const legacy = await f.make();
    assert.equal(
      (await f.call("owner", "orders", { id: legacy.id }))[0].destination,
      undefined,
    );
  } finally {
    await f.db.close?.();
  }
});
test("SEAM-PIN-PHONE: private customer profile binds a new pin to the exact phone order before verified payment, rejects stale address and exposes driver directions without dispatch coordinate entry", async () => {
  const f = await phonePaymentFixture();
  try {
    const p = await f.makePhone(true);
    assert.equal(
      (await f.http("view", { linkId: p.linkId, token: p.token })).status,
      200,
    );
    const deliveryPin = pin(p.o.address.street);
    const bad = await f.confirm(p, {
      deliveryPin: { ...deliveryPin, addressKey: "wrong-address" },
    });
    assert.equal(bad.status, 400);
    const result = await f.confirm(p, { deliveryPin });
    assert.equal(result.status, 200, JSON.stringify(result.body));
    assert.deepEqual(result.body.profile.deliveryPin, deliveryPin);
    assert.equal(result.body.profileConfirmed, true);
    const saved = (
      await f.db.query(
        "SELECT latitude,longitude FROM dispatch_destinations WHERE order_id=$1",
        [p.o.id],
      )
    ).rows[0];
    assert.deepEqual(
      { latitude: Number(saved.latitude), longitude: Number(saved.longitude) },
      { latitude: 6.45, longitude: 3.46 },
    );
    await f.start();
    await f.pay(p);
    await f.transition(p.o, "preparing");
    await f.call("owner", "delivery.coverage.confirm", {
      orderId: p.o.id,
      reason: "Synthetic qualified current address coverage review",
    });
    await f.assign(p.o);
    const current = (
      await f.call("driver", "orders", { active: "1", id: p.o.id })
    )[0];
    assert.deepEqual(current.destination, { latitude: 6.45, longitude: 3.46 });
    assert.equal(
      (await f.call("owner", "orders", { id: p.o.id }))[0].payment_status,
      "verified",
    );
  } finally {
    await f.db.close?.();
  }
});

test("SEAM-PIN-RETURNING-PHONE: a matching saved customer pin is offered privately without inventing a new destination, and another address is not reused",async()=>{
 const f=await phonePaymentFixture();try{
 const p=await f.makePhone(false),a=p.o.address,point={latitude:6.45,longitude:3.46,confirmed:true,addressKey:deliveryAddressKey(a.street,a.zone)};
 await f.db.query("INSERT INTO account_addresses(id,customer_id,label,street,zone,phone,details) VALUES($1,$2,'Synthetic saved home',$3,$4,$5,$6)",[id(),p.o.customer_id,a.street,a.zone,a.phone,JSON.stringify({deliveryPin:point})]);
 const view=await f.http('view',{linkId:p.linkId,token:p.token});assert.equal(view.status,200);assert.deepEqual(view.body.profile.deliveryPin,point);
 assert.equal(Number((await f.db.query('SELECT count(*) n FROM dispatch_destinations WHERE order_id=$1',[p.o.id])).rows[0].n),0);
 await f.db.query("UPDATE account_addresses SET street='A different saved street' WHERE customer_id=$1",[p.o.customer_id]);
 const changed=await f.http('view',{linkId:p.linkId});assert.equal(changed.body.profile.deliveryPin,undefined);
 }finally{await f.db.close?.();}
});

test("SEAM-PIN-RUNTIME: saved-pin private view and explicit current-order destination confirmation run under the existing restricted server grants",async()=>{
 const {createDatabase}=await import('../apps/web/lib/db');const {readFile}=await import('node:fs/promises');const db=await createDatabase('memory://');
 try{
  await db.exec(await readFile('database/bootstrap.sql','utf8'));await db.exec('SET search_path TO easygas_private,pg_catalog');const f=await phonePaymentFixture(db),p=await f.makePhone(false),a=p.o.address,point={latitude:6.45,longitude:3.46,confirmed:true as const,addressKey:deliveryAddressKey(a.street,a.zone)};
  await db.query("INSERT INTO account_addresses(id,customer_id,label,street,zone,phone,details) VALUES($1,$2,'Synthetic runtime saved address',$3,$4,$5,$6)",[id(),p.o.customer_id,a.street,a.zone,a.phone,JSON.stringify({deliveryPin:point})]);
  await db.exec('SET search_path TO easygas_private,pg_catalog; SET ROLE easygas_server');
  const view=await f.http('view',{linkId:p.linkId,token:p.token});assert.equal(view.status,200);assert.deepEqual(view.body.profile.deliveryPin,point);
  const profile=await f.confirm(p,{deliveryPin:point});assert.equal(profile.status,200);assert.equal(profile.body.profileConfirmed,true);
  assert.equal(Number((await db.query('SELECT count(*) n FROM dispatch_destinations WHERE order_id=$1',[p.o.id])).rows[0].n),1);
 }finally{await db.exec('RESET ROLE');await db.close?.();}
});
