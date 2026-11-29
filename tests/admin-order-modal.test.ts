import test from "node:test";
import { renderClientOrder } from "./helpers/client-order-renderer";
import assert from "node:assert/strict";
import React from "react";
import { renderToStaticMarkup as render } from "react-dom/server";
import AdminOrderDetails, {
  orderDetailActions,
  OrderStatusAction,
  OrderHistory,
} from "../apps/web/components/admin-order-details";
import {
  OrderOperations,
  OrderCommunication,
} from "../apps/web/components/order-operations";
import { fixture } from "./helpers/order-tracking-fixture";
const order: any = {
  id: "private-order-id",
  customer_id: "private-customer-id",
  reference: "EG-2026-MODAL",
  status: "delivered",
  payment_status: "verified",
  payment_method: "wallet",
  total_kobo: 1580000,
  tracking_version: 4,
  customer_name: "Synthetic customer",
  address: { street: "Synthetic street", zone: "Lekki", phone: "08012345678" },
  delivery_date: "2026-11-21",
  delivery_window: "09:00–12:00",
  gas_lines: [
    {
      id: "private-line-id",
      grams: 6000,
      capacity_grams: 6000,
      unit_price_kobo: 180000,
      subtotal_kobo: 1080000,
      inspected_at: "2026-11-19T01:00:00Z",
    },
  ],
  items: [],
  events: [],
};
const owner = { id: "owner", role: "owner" };
test("AORD-SUMMARY: completed order opens one summary dialog with four tabs, no forms, hidden IDs, prep actions or mounted history/invoice", async () => {
  const html = await renderClientOrder(
    React.createElement(AdminOrderDetails, {
      order,
      user: owner,
      onClose() {},
      onChanged() {},
    }),
  );
  assert.equal((html.match(/role="dialog"/g) ?? []).length, 1);
  assert.match(html, /Overview/);
  assert.match(html, /Items/);
  assert.match(html, /Payment/);
  assert.match(html, /History/);
  assert.match(html, /Synthetic street/);
  assert.doesNotMatch(
    html,
    /<form|private-order-id|private-customer-id|private-line-id|Add items|Confirm address|Record messaging|More actions|Invoice notes|Loading visit/,
  );
  assert.deepEqual(orderDetailActions(order, owner), []);
  const review = "Coverage evidence is still required";
  const active = await renderClientOrder(
    React.createElement(AdminOrderDetails, {
      order: { ...order, status: "placed", operational_review: review },
      user: owner,
      onClose() {},
      onChanged() {},
    }),
  );
  assert.match(active, /Coverage evidence is still required/);
});
test("AORD-ACTIONS: status and role determine available workflows; paid/assigned orders cannot offer additions, finance cannot update delivery and only provisional customers expose messaging", () => {
  const early = {
    ...order,
    status: "placed",
    payment_status: "unpaid",
    payment_method: "cash_on_delivery",
  };
  const ids = (o: any, u: any) => orderDetailActions(o, u).map((a) => a.id);
  assert.ok(ids(early, owner).includes("additions"));
  assert.ok(ids(early, owner).includes("transition"));
  assert.ok(
    !ids({ ...early, payment_status: "verified" }, owner).includes("additions"),
  );
  assert.ok(
    !ids({ ...early, attempt: { id: "existing-attempt" } }, owner).includes(
      "additions",
    ),
  );
  assert.ok(!ids({ ...order, status: "assigned" }, owner).includes("coverage"));
  assert.deepEqual(
    ids({ ...order, status: "out_for_delivery" }, { role: "finance" }),
    [],
  );
  assert.deepEqual(ids(early, { role: "customer" }), []);
  assert.ok(
    ids(early, { role: "finance" }).every((s) => s.startsWith("inspection:")),
  );
  assert.ok(!ids(early, owner).includes("consent"));
  assert.deepEqual(ids({ ...order, customer_provisional: true }, owner), [
    "consent",
    "invite",
  ]);
});
test("AORD-FORMS: status form shows only relevant fields, communications keep context IDs hidden and private history excludes messaging forms", () => {
  const placed = render(
    React.createElement(OrderStatusAction, {
      order: { ...order, status: "placed" },
      drivers: [],
      onDone() {},
    }),
  );
  assert.doesNotMatch(placed, /name="driverId"|name="failureReason"|delivered/);
  const preparing = render(
    React.createElement(OrderStatusAction, {
      order: { ...order, status: "preparing" },
      drivers: [],
      onDone() {},
    }),
  );
  assert.match(preparing, /name="driverId"/);
  assert.doesNotMatch(preparing, /name="failureReason"/);
  for (const kind of ["consent", "invite"] as const) {
    const html = render(
      React.createElement(OrderCommunication, {
        order,
        kind,
        contextual: true,
      }),
    );
    assert.match(html, /type="hidden"/);
    assert.doesNotMatch(html, />Provisional customer ID|>Order ID/);
  }
  const history = render(
    React.createElement(OrderOperations, {
      order,
      user: owner,
      embedded: true,
      historyOnly: true,
    }),
  );
  assert.doesNotMatch(
    history,
    /channels.consent|messaging consent|completion invitation|<form/,
  );
});
test("AORD-HISTORY: timeline retains original notes with eight bounded records and lazy visit evidence", () => {
  const events = Array.from({ length: 12 }, (_, i) => ({
    version: i,
    status: "accepted",
    note: `Original history ${i}`,
    created_at: "2026-11-19T01:00:00Z",
  }));
  const html = render(
    React.createElement(OrderHistory, {
      order: {
        ...order,
        events,
        operational_review: "Original coverage review note",
      },
      user: owner,
    }),
  );
  assert.equal((html.match(/<li>/g) ?? []).length, 8);
  assert.match(html, /Original history 11/);
  assert.match(html, /Original coverage review note/);
  assert.match(html, /Page 1 of 2/);
  assert.doesNotMatch(html, /Loading visit/);
});
test("AORD-SCOPE: canonical staff provisional flag is scoped, absent from customer payloads and cannot expose another customer's order", async () => {
  const f = await fixture();
  try {
    const made = await f.make();
    let snapshot = await f.snapshot(made.id);
    assert.equal(snapshot.customer_provisional, false);
    await f.db.query("UPDATE users SET provisional=true WHERE id=$1", [
      f.actors.customer.id,
    ]);
    snapshot = await f.snapshot(made.id);
    assert.equal(snapshot.customer_provisional, true);
    await f.db.query("UPDATE users SET provisional=false WHERE id=$1", [
      f.actors.customer.id,
    ]);
    const own = (await f.call("customer", "orders", { id: made.id }))[0];
    assert.equal(Object.hasOwn(own, "customer_provisional"), false);
    assert.deepEqual(await f.call("commercial", "orders", { id: made.id }), []);
    assert.deepEqual(await f.call("driver", "orders", { id: made.id }), []);
    assert.equal(Object.hasOwn(snapshot, "delivery_code_hash"), false);
  } finally {
    await f.db.close?.();
  }
});

test("AORD-REFILL-FORM: tanker refill completion requests full supply/photo handover without a customer code or cylinder serial registration", async () => {
  const html=await renderClientOrder(React.createElement(AdminOrderDetails,{order:{...order,status:'out_for_delivery',items:[]},user:owner,initialAction:'complete',onClose(){},onChanged(){}}));
  assert.match(html,/current-visit refill photo/);
  assert.match(html.match(/<input[^>]*name="handover"[^>]*>/)?.[0]??"",/required/);
  assert.doesNotMatch(html,/name="code"|cylinder serials|customer&#x27;s code/);
});
test("AORD-PRODUCT-FORM: physical product completion retains the required six-digit customer code and full handover", async () => {
  const html=await renderClientOrder(React.createElement(AdminOrderDetails,{order:{...order,status:'out_for_delivery',gas_lines:[],items:[{product_id:'hose',quantity:1}]},user:owner,initialAction:'complete',onClose(){},onChanged(){}}));
  assert.match(html.match(/<input[^>]*name="code"[^>]*>/)?.[0]??"",/required/);
  assert.match(html,/pattern="\[0-9\]\{6\}"/);
  assert.match(html.match(/<input[^>]*name="handover"[^>]*>/)?.[0]??"",/required/);
});

test('DAY-MODAL: daily office actions wait for driver start, scale supply and current photo without offering unusable pickup actions',async()=>{
 const view=(status:string,supplied:number,photo:boolean)=>renderClientOrder(React.createElement(AdminOrderDetails,{order:{...order,status,driver_id:'driver',daily_run:{grams:6000,supplied_grams:supplied,photo_ready:photo}},user:owner,onClose(){},onChanged(){}}));
 assert.match(await view('assigned',0,false),/disabled=""[^>]*>Awaiting driver start/);assert.match(await view('out_for_delivery',0,false),/disabled=""[^>]*>Awaiting driver refill/);assert.match(await view('out_for_delivery',6000,false),/disabled=""[^>]*>Awaiting refill photo/);assert.match(await view('out_for_delivery',6000,true),/>Confirm delivery<\/button>/);assert.doesNotMatch(await view('assigned',0,false),/Renew meter calibration|Issue LPG load/);
});

test('DAY-MODAL-SETUP: unlinked assigned orders and old load deep links show only daily setup; actual legacy custody is read-only guidance',async()=>{
 const assigned={...order,status:'assigned',driver_id:'D'};
 const actions=orderDetailActions(assigned,owner);
 assert(actions.some(a=>a.id==='daily-setup'));
 assert(!actions.some(a=>['meter-calibration','lpg-load'].includes(a.id)));
 for(const initialAction of ['', 'lpg-load','meter-calibration']){
  const html=await renderClientOrder(React.createElement(AdminOrderDetails,{order:assigned,user:owner,initialAction,onClose(){},onChanged(){}}));
  assert.doesNotMatch(html,/Issue vehicle LPG load|Calibrated mass meter|Renew meter calibration|Current cumulative mass meter|Earlier metered workflow/);
  assert.match(html,/Today’s deliveries|Set up daily delivery/);
 }
 const legacy=await renderClientOrder(React.createElement(AdminOrderDetails,{order:{...assigned,legacy_lpg:true},user:owner,onClose(){},onChanged(){}}));
 assert.match(legacy,/earlier recorded LPG handover/);assert.doesNotMatch(legacy,/Issue vehicle LPG load|Start delivery day/);
});
