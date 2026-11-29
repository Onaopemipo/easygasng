import test from "node:test";
import assert from "node:assert/strict";
import { id } from "../apps/web/lib/auth";
import { fixture as driverFixture } from "./helpers/order-tracking-fixture";
import { fixture as technicianFixture } from "./helpers/service-fixture";

test("ACCEPT-01/03: driver acceptance needs no text, retains one audited response and rejects missing decline reason, foreign/stale/expired assignments", async () => {
  const f = await driverFixture();
  try {
    const o = await f.assigned();
    await f.call("driver", "driver.restrict", {});
    const request = {
      orderId: o.id,
      version: o.tracking_version,
      decision: "acknowledged",
      operationKey: id(),
    };
    await assert.rejects(() =>
      f.call("driver", "dispatch.respond", {
        ...request,
        decision: "rejected",
      }),
    );
    await assert.rejects(() => f.call("owner", "dispatch.respond", request));
    await assert.rejects(
      () =>
        f.call("driver", "dispatch.respond", {
          ...request,
          version: o.tracking_version - 1,
        }),
      /changed/i,
    );
    await f.db.query(
      "UPDATE orders SET delivery_code_expires_at=now()-interval '1 minute' WHERE id=$1",
      [o.id],
    );
    await assert.rejects(
      () => f.call("driver", "dispatch.respond", request),
      /expired/i,
    );
    await f.db.query(
      "UPDATE orders SET delivery_code_expires_at=now()+interval '1 hour' WHERE id=$1",
      [o.id],
    );
    await f.call("driver", "dispatch.respond", request);
    await f.call("driver", "dispatch.respond", request);
    await f.call("driver", "dispatch.respond", {
      ...request,
      operationKey: id(),
    });
    const responses = await f.db.query(
      "SELECT * FROM dispatch_responses WHERE driver_id=$1",
      [f.actors.driver.id],
    );
    assert.equal(responses.rows.length, 1);
    assert.equal(responses.rows[0].reason, "Assignment accepted");
    assert.equal(responses.rows[0].decision, "acknowledged");
    assert.ok(responses.rows[0].created_at);
    const current = (await f.call("driver", "orders", { active: "1" }))[0];
    assert.equal(current.status, "assigned");
    assert.equal(current.payment_status, o.payment_status);
    assert.equal(current.attempt.state, "assigned");
    await assert.rejects(
      () =>
        f.call("driver", "dispatch.respond", {
          ...request,
          decision: "rejected",
          reason: "Changed decision",
          operationKey: id(),
        }),
      /already recorded/i,
    );
  } finally {
    await f.db.close?.();
  }
});

test("ACCEPT-02/03: technician accepts without text, duplicate retry has one event, decline and authorisation guards remain", async () => {
  const f = await technicianFixture();
  try {
    const b = await f.call("customer", "booking.create", f.input());
    for (const status of ["confirmed", "assigned"])
      await f.call("service_manager", "booking.transition", {
        bookingId: b.id,
        status,
        reason: "Synthetic operations assignment",
      });
    await f.call("technician", "technician.restrict", {});
    let current = (await f.call("technician", "bookings"))[0];
    const request = {
      bookingId: b.id,
      version: current.version,
      decision: "acknowledged",
      operationKey: id(),
    };
    await assert.rejects(() =>
      f.call("technician", "booking.assignment.respond", {
        ...request,
        decision: "declined",
      }),
    );
    await assert.rejects(() =>
      f.call("owner", "booking.assignment.respond", request),
    );
    await assert.rejects(
      () =>
        f.call("technician", "booking.assignment.respond", {
          ...request,
          version: current.version - 1,
        }),
      /Refresh/,
    );
    await f.call("technician", "booking.assignment.respond", request);
    await f.call("technician", "booking.assignment.respond", request);
    await f.call("technician", "booking.assignment.respond", {
      ...request,
      operationKey: id(),
    });
    current = (await f.call("technician", "bookings"))[0];
    assert.equal(current.assignment_response, "acknowledged");
    assert.equal(current.assignment_response_reason, "Assignment accepted");
    assert.equal(current.status, "assigned");
    const events = await f.db.query(
      "SELECT * FROM service_booking_events WHERE booking_id=$1 AND note LIKE 'Technician acknowledged assignment:%'",
      [b.id],
    );
    assert.equal(events.rows.length, 1);
    assert.equal(events.rows[0].actor_id, f.actors.technician.id);
    assert.ok(events.rows[0].created_at);
    await assert.rejects(() =>
      f.call("technician", "booking.work.start", {
        bookingId: b.id,
        version: current.version,
        reason: "Cannot bypass actual work authorisation",
      }),
    );
    await assert.rejects(
      () =>
        f.call("technician", "booking.assignment.respond", {
          ...request,
          decision: "declined",
          reason: "Changed decision",
          operationKey: id(),
        }),
      /already recorded/,
    );
  } finally {
    await f.db.close?.();
  }
});
