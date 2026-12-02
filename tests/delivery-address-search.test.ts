import test from "node:test";
import { fixture } from "./helpers/order-tracking-fixture";
import { id } from "../apps/web/lib/auth";
import assert from "node:assert/strict";
import { createDatabase, migrate, one } from "../apps/web/lib/db";
import { searchDeliveryAddress } from "../apps/web/lib/delivery-address-search";
import { deliveryAddressSuggestions } from "../packages/business-rules/src/delivery-address-search";
import { validateCustomerDeliveryPin } from "../apps/web/lib/customer-delivery-pin";
import { deliveryAddressKey } from "../packages/business-rules/src/delivery-pin";
const feature = (longitude = 3.42, latitude = 6.43, p: any = {}) => ({
  geometry: { type: "Point", coordinates: [longitude, latitude] },
  properties: {
    countrycode: "NG",
    type: "street",
    name: "Adeola Odeku Street",
    city: "Victoria Island",
    state: "Lagos",
    country: "Nigeria",
    ...p,
  },
});
const area = { name: "Victoria Island", city: "Lagos", country: "Nigeria" };
test("ADDR29-FILTER: provider assistance accepts only finite in-area Nigerian street/building points, never foreign pins or invented area centres", () => {
  const result = deliveryAddressSuggestions(
    {
      features: [
        feature(),
        feature(),
        feature(152, -27, { countrycode: "AU" }),
        feature(NaN),
        feature(3.42, 6.43, {
          osm_key: "highway",
          type: "house",
          osm_value: "traffic_signals",
        }),
        feature(3.421, 6.431, {
          street: "Adeola Odeku Street",
          housenumber: "27",
          type: "house",
        }),
      ],
    },
    area,
  );
  assert.equal(result.length, 2);
  assert.equal(result[0].precision, "street");
  assert.equal(result[1].precision, "building");
  assert.equal(
    deliveryAddressSuggestions(
      {
        features: [
          feature(3.421, 6.431, {
            street: "Adeola Odeku Street",
            housenumber: "300",
            type: "house",
          }),
          feature(),
        ],
      },
      area,
      "27 Adeola Odeku Street",
    ).length,
    1,
    "a different building number is not suggested as this house",
  );
  assert.deepEqual(deliveryAddressSuggestions({}, area), []);
});
test("ADDR29-API: real database area authority, bounded provider request/cache/rate limits and backend confirmation work independently of ordering country", async () => {
  const db = await createDatabase("memory://");
  await migrate(db);
  let requests = 0;
  const fetcher = (async (url: any, opts: any) => {
    requests++;
    const u = new URL(url);
    assert.equal(u.host, "photon.komoot.io");
    assert(u.searchParams.get("q")!.includes("Victoria Island"));
    assert.equal(
      u.searchParams.get("bbox"),
      "3.3859904,6.3900279,3.4659904,6.4700279",
    );
    assert(!u.searchParams.has("lat") && !u.searchParams.has("lon"));
    assert.equal(opts.redirect, "error");
    return Response.json({ features: [feature()] });
  }) as typeof fetch;
  try {
    const input = { street: "27 Adeola Odeku Street", zone: area.name };
    const r = await searchDeliveryAddress(db, input, fetcher);
    assert.equal(r.suggestions.length, 1);
    assert.equal(requests, 1);
    assert.deepEqual(await searchDeliveryAddress(db, input, fetcher), r);
    assert.equal(requests, 1);
    await assert.rejects(() =>
      searchDeliveryAddress(
        db,
        { ...input, latitude: -27, longitude: 152 },
        fetcher,
      ),
    );
    await assert.rejects(
      () => searchDeliveryAddress(db, { ...input, zone: "Brisbane" }, fetcher),
      /supported delivery area/,
    );
    const pin = {
      latitude: r.suggestions[0].latitude,
      longitude: r.suggestions[0].longitude,
      confirmed: true,
      addressKey: deliveryAddressKey(input.street, input.zone),
    };
    const f = await fixture(db);
    const order = await f.call("customer", "checkout", {
      items: [{ productId: "hose", quantity: 1 }],
      address: {
        name: "Synthetic overseas buyer",
        phone: "08012345678",
        ...input,
        deliveryPin: pin,
      },
      date: new Date(Date.now() + 3 * 86400000).toISOString().slice(0, 10),
      window: "14:00–18:00",
      paymentMethod: "cash_on_delivery",
      idempotencyKey: id(),
    });
    const destination = await one(
      db,
      "SELECT latitude,longitude FROM dispatch_destinations WHERE order_id=$1",
      [order.id],
    );
    assert(destination);
    assert.equal(Number(destination.latitude), 6.43);
    assert.equal(Number(destination.longitude), 3.42);
    await validateCustomerDeliveryPin(
      db,
      { ...input, deliveryPin: pin },
      "lagos",
    );
    await assert.rejects(
      () =>
        validateCustomerDeliveryPin(
          db,
          { ...input, street: "Another street", deliveryPin: pin },
          "lagos",
        ),
      /Confirm the map pin/,
    );
    await assert.rejects(
      () =>
        validateCustomerDeliveryPin(
          db,
          { ...input, deliveryPin: { ...pin, latitude: -27, longitude: 152 } },
          "lagos",
        ),
      /outside Victoria Island/,
    );
    await assert.rejects(
      () =>
        searchDeliveryAddress(
          db,
          { ...input, street: "Provider fails address" },
          (async () => new Response("bad", { status: 503 })) as typeof fetch,
        ),
      /unavailable/,
    );
    await assert.rejects(
      () =>
        searchDeliveryAddress(
          db,
          { ...input, street: "Provider large address" },
          (async () => new Response("x".repeat(65537))) as typeof fetch,
        ),
      /unavailable/,
    );
    await db.query("UPDATE auth_attempts SET attempts=20 WHERE key=$1", [
      (await import("../apps/web/lib/auth")).digest("delivery-address-search"),
    ]);
    await assert.rejects(
      () =>
        searchDeliveryAddress(
          db,
          { ...input, street: "Budget capped address" },
          fetcher,
        ),
      /busy/,
    );
    await db.query("UPDATE delivery_locations SET active=false WHERE name=$1", [
      area.name,
    ]);
    await assert.rejects(
      () => searchDeliveryAddress(db, input, fetcher),
      /supported delivery area/,
    );
    assert.equal(
      requests,
      1,
      "disabled area/cache must not bypass current service authority",
    );
  } finally {
    await db.close?.();
  }
});
