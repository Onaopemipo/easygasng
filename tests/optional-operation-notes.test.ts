import test, { after } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { createRequire } from "node:module";
import { build } from "esbuild";
import { id } from "../apps/web/lib/auth";
import { one } from "../apps/web/lib/db";
import {
  operationNoteMode,
  operationNoteRequired,
} from "../packages/business-rules/src/operation-notes";
import { operationNoteSchema } from "../apps/web/lib/operation-notes";
import { phonePaymentFixture } from "./helpers/phone-order-payment-fixture";
import {
  fixture as serviceFixture,
  begin,
  authoriseWork,
  serviceProof,
} from "./helpers/service-fixture";

test("ONOTE-POLICY: routine comments accept omitted, empty, whitespace and short text; exception and unknown actions retain their requirements", () => {
  const rows: [string, string, any][] = [
    ...["accepted", "preparing", "assigned", "out_for_delivery"].map(
      (status) =>
        ["order.transition", "note", { status }] as [string, string, any],
    ),
    ...["confirmed", "assigned", "en_route", "in_progress"].map(
      (status) =>
        ["booking.transition", "reason", { status }] as [string, string, any],
    ),
    ...[
      "dispatch.assign",
      "delivery.pickup",
      "delivery.arrived",
      "delivery.reschedule",
      "booking.reschedule",
      "booking.work.start",
    ].map((a) => [a, "reason", {}] as [string, string, any]),
    ["pos.close", "note", {}],
    ["booking.acknowledge", "notes", { accepted: true }],
    ["booking.settlement.consent", "notes", { accepted: true }],
  ];
  for (const [action, field, values] of rows) {
    assert.equal(operationNoteMode(action, field, values), "optional", action);
    const schema = operationNoteSchema(action, values, field);
    for (const value of [undefined, "", "  "])
      assert(schema.parse(value).length > 5, action);
    assert.equal(schema.parse(" x "), "x");
    assert.throws(() => schema.parse("x".repeat(501)));
    assert.throws(() => schema.parse(12));
  }
  for (const [action, field, values] of [
    ["order.transition", "note", { status: "cancelled" }],
    ["order.transition", "note", { status: "delivery_failed" }],
    ["booking.transition", "reason", { status: "failed" }],
    ["booking.acknowledge", "notes", { accepted: false }],
    ["booking.settlement.consent", "notes", { accepted: false }],
    ["dispatch.reassign", "reason", {}],
    ["delivery.return", "reason", {}],
    ["delivery.help", "reason", {}],
  ] as [string, string, any][]) {
    assert.equal(operationNoteRequired(action, field, values, false), true);
    for (const value of [undefined, "", "  ", "x"])
      assert.throws(
        () => operationNoteSchema(action, values, field).parse(value),
        action,
      );
  }
  for (const action of [
    "bulk.load.issue",
    "bulk.meter.recalibrate",
    "booking.assessment.save",
    "booking.report",
    "setting.propose",
    "trip.event",
  ])
    assert.equal(
      operationNoteRequired(action, "reason", {}, true),
      true,
      action,
    );
});

test("ONOTE-ORDER: canonical order preparation, initial assignment and arrival need no prose; payment, measured custody, exceptions, role and version guards remain", async () => {
  const f = await phonePaymentFixture();
  try {
    const trip = await f.start(),
      p = await f.makePhone();
    await assert.rejects(
      () =>
        f.run("dispatcher", "dispatch.assign", {
          orderId: p.o.id,
          driverId: f.actors.driver.id,
          version: 0,
          prepare: true,
        }),
      /payment|confirmed|version|changed/i,
    );
    await f.http("view", { linkId: p.linkId, token: p.token });
    await f.confirm(p);
    await f.pay(p);
    await f.call("owner", "delivery.coverage.confirm", {
      orderId: p.o.id,
      reason: "Synthetic actual address review fixture",
    });
    let o = await f.snapshot(p.o.id);
    await f.run("owner", "order.transition", {
      id: o.id,
      status: "preparing",
      version: o.tracking_version,
      note: "  ",
    });
    o = await f.snapshot(o.id);
    assert.equal(o.events.at(-1).note, "Order status updated to preparing");
    await f.run("dispatcher", "dispatch.assign", {
      orderId: o.id,
      driverId: f.actors.driver.id,
      version: o.tracking_version,
    });
    o = await f.snapshot(o.id);
    assert.equal(o.status, "assigned");
    await f.ack(o);
    await assert.rejects(
      () =>
        f.run("driver", "delivery.pickup", {
          orderId: o.id,
          version: o.tracking_version,
          manifest: o.manifest,
        }),
      /measured vehicle LPG load/,
    );
    await assert.rejects(() =>
      f.run("inventory", "bulk.load.issue", {
        tripId: trip.id,
        meterId: f.meter.id,
        grams: 10000,
        meterReadingGrams: 100000,
        orderIds: [o.id],
      }),
    );
    const load = await f.run("inventory", "bulk.load.issue", {
      tripId: trip.id,
      meterId: f.meter.id,
      grams: 10000,
      meterReadingGrams: 100000,
      orderIds: [o.id],
      reason: "Synthetic actual measured loading evidence",
    });
    await f.run("driver", "bulk.load.acknowledge", {
      loadId: load.id,
      version: 1,
      returnGrams: 10000,
      meterReadingGrams: 100000,
      reason: "Synthetic independently observed receipt",
    });
    await f.run("driver", "delivery.pickup", {
      orderId: o.id,
      version: o.tracking_version,
      manifest: o.manifest,
    });
    o = await f.snapshot(o.id);
    await f.run("driver", "order.transition", {
      id: o.id,
      status: "out_for_delivery",
      version: o.tracking_version,
      note: "x",
    });
    o = await f.snapshot(o.id);
    assert.equal(o.events.at(-1).note, "x");
    await assert.rejects(
      () =>
        f.run("driver", "delivery.arrived", {
          orderId: o.id,
          version: o.tracking_version - 1,
        }),
      /changed|version/,
    );
    await f.run("driver", "delivery.arrived", {
      orderId: o.id,
      version: o.tracking_version,
    });
    o = await f.snapshot(o.id);
    assert(o.attempt.arrived_at);
    await assert.rejects(() =>
      f.run("driver", "order.transition", {
        id: o.id,
        status: "delivery_failed",
        version: o.tracking_version,
        failureReason: "other",
        note: " ",
      }),
    );
    await assert.rejects(
      () =>
        f.run("customer", "delivery.help", {
          orderId: o.id,
          version: o.tracking_version,
          reason: "Genuine exception needing review",
        }),
      /permission|assigned|access/i,
    );
  } finally {
    await f.db.close?.();
  }
});

test("ONOTE-SERVICE: normal technician progression and rescheduling omit notes; failed work and assessment findings still need details", async () => {
  const f = await serviceFixture();
  try {
    const b = await f.call("customer", "booking.create", f.input());
    for (const status of ["confirmed", "assigned"])
      await f.call("service_manager", "booking.transition", {
        bookingId: b.id,
        status,
      });
    for (const status of ["en_route", "in_progress"])
      await f.call("technician", "booking.transition", {
        bookingId: b.id,
        status,
        reason: " ",
      });
    const current = (await f.call("owner", "bookings", { id: b.id }))[0];
    assert.equal(current.status, "in_progress");
    await assert.rejects(() =>
      f.call("technician", "booking.transition", {
        bookingId: b.id,
        status: "failed",
        reason: " ",
      }),
    );
    await assert.rejects(() =>
      f.call("technician", "booking.assessment.save", {
        bookingId: b.id,
        version: current.version,
      }),
    );
    const slot = await f.createSlot(4),
      next = await f.call("customer", "booking.create", f.input(slot.id)),
      alternate = await f.createSlot(6);
    await assert.rejects(
      () =>
        f.call("customer", "booking.transition", {
          bookingId: next.id,
          status: "confirmed",
        }),
      /permission/i,
    );
    const version = (await f.call("customer", "bookings", { id: next.id }))[0]
      .version;
    await f.call("customer", "booking.reschedule", {
      bookingId: next.id,
      version,
      slotId: alternate.id,
    });
    assert.equal(
      (await f.call("customer", "bookings", { id: next.id }))[0].slot_id,
      alternate.id,
    );
  } finally {
    await f.db.close?.();
  }
});

test("ONOTE-CASH: balanced cash-up omits commentary; discrepancy still requires its explanation and independent verification", async () => {
  const f = await serviceFixture();
  try {
    let shift = await f.call("owner", "pos.open", {
      branchId: "lagos",
      openingKobo: 10000,
    });
    await assert.rejects(
      () =>
        f.call("owner", "pos.close", { shiftId: shift.id, countedKobo: 9000 }),
      /cash-up discrepancy/,
    );
    const result = await f.call("owner", "pos.close", {
      shiftId: shift.id,
      countedKobo: 10000,
      note: "  ",
    });
    assert.equal(result.varianceKobo, 0);
    assert.equal(
      (await one(f.db, "SELECT status FROM pos_shifts WHERE id=$1", [
        shift.id,
      ]))!.status,
      "submitted",
    );
    assert.deepEqual(
      await f.call("owner", "pos.close", {
        shiftId: shift.id,
        countedKobo: 10000,
      }),
      result,
    );
  } finally {
    await f.db.close?.();
  }
});

test("ONOTE-CONSENT: customer can accept a genuinely documented paid service without commentary; blank declined concerns cannot open an empty dispute", async () => {
  const f = await serviceFixture();
  try {
    const b = await begin(f);
    await authoriseWork(f, b.id);
    await serviceProof(f, b.id);
    await f.call("technician", "booking.report", {
      bookingId: b.id,
      outcome: "success",
      responses: [
        {
          id: "equipment_check",
          passed: true,
          notes: "Synthetic actually documented inspection",
        },
      ],
      findings: "Synthetic observed service findings",
      workPerformed: "Synthetic documented work performed",
      recommendations: "No further synthetic work required",
    });
    await assert.rejects(() =>
      f.call("customer", "booking.acknowledge", {
        bookingId: b.id,
        accepted: false,
        notes: " ",
      }),
    );
    assert.equal(
      Number(
        (await one(
          f.db,
          "SELECT count(*) AS n FROM operational_incidents WHERE category='service_dispute' AND target=$1",
          [b.id],
        ))!.n,
      ),
      0,
    );
    await f.call("customer", "booking.acknowledge", {
      bookingId: b.id,
      accepted: true,
    });
    const current = (await f.call("customer", "bookings", { id: b.id }))[0];
    assert.equal(current.status, "completed");
    assert.equal(
      (await one(
        f.db,
        "SELECT notes FROM service_acknowledgements WHERE customer_id=$1",
        [f.actors.customer.id],
      ))!.notes,
      "Customer accepted documented service",
    );
  } finally {
    await f.db.close?.();
  }
});
