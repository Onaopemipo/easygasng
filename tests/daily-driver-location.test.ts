import test from "node:test";
import assert from "node:assert/strict";
import { setup } from "./helpers/daily-delivery-fixture";
import { id } from "../apps/web/lib/auth";
test("DAYGPS-CONSENT: driver opts into the existing daily trip once, office sees the genuine observation, replay and withdrawal retain authority", async () => {
  const f = await setup();
  try {
    await f.start();
    const before = await f.call("driver", "driver.location");
    assert(before.dailyRun);
    assert.equal(before.trip.location_consent, false);
    const input = {
      tripId: before.trip.id,
      version: Number(before.trip.version),
      consent: true,
      operationKey: id(),
    };
    const enabled = await f.call("driver", "trip.location.enable", input);
    assert(enabled.ok);
    assert((await f.call("driver", "trip.location.enable", input)).replayed);
    const current = await f.call("driver", "driver.location");
    assert(current.trip.location_consent);
    assert.equal(current.trip.id, before.trip.id);
    const recordedAt = new Date().toISOString();
    await f.run("driver", "trip.sync", {
      tripId: current.trip.id,
      events: [
        {
          id: id(),
          sequence: current.trip.nextSequence,
          kind: "gps",
          recordedAt,
          payload: { lat: 6.4501, lng: 3.4001, accuracy: 8 },
        },
      ],
    });
    const office = await f.call("owner", "fleet.summary");
    const position = office.trips.find((t: any) => t.id === current.trip.id)
      .location.lastKnown;
    assert.equal(position.lat, 6.4501);
    assert.equal(position.recordedAt, recordedAt);
    assert.equal(
      Number(
        (
          await f.db.query(
            "SELECT count(*) n FROM audit_events WHERE action='trip.location.enable' AND target=$1",
            [current.trip.id],
          )
        ).rows[0].n,
      ),
      1,
    );
    await f.run("driver", "trip.location.revoke", { tripId: current.trip.id });
    assert.equal(
      (await f.call("owner", "fleet.summary")).trips.find(
        (t: any) => t.id === current.trip.id,
      ).location.status,
      "last_known_only",
    );
  } finally {
    await f.db.close?.();
  }
});
test("DAYGPS-SECURITY: owner/customer, other driver/branch, denied consent, stale version, ended trip and disabled release cannot enable capture", async () => {
  const f = await setup();
  try {
    await f.start();
    const { trip } = await f.call("driver", "driver.location");
    const input = {
      tripId: trip.id,
      version: Number(trip.version),
      consent: true,
    };
    for (const who of ["owner", "customer"])
      await assert.rejects(() => f.run(who, "trip.location.enable", input));
    await assert.rejects(() =>
      f.run("driver", "trip.location.enable", { ...input, consent: false }),
    );
    await assert.rejects(
      () =>
        f.run("driver", "trip.location.enable", {
          ...input,
          version: input.version + 1,
        }),
      /Trip changed/,
    );
    const priorNodeEnv = process.env.NODE_ENV,
      priorField = process.env.EASYGAS_FIELD_OPERATIONS_ENABLED;
    try {
      process.env.NODE_ENV = "production";
      process.env.EASYGAS_FIELD_OPERATIONS_ENABLED = "false";
      await assert.rejects(
        () => f.run("driver", "trip.location.enable", input),
        /Field operations require/,
      );
    } finally {
      if (priorNodeEnv === undefined) delete process.env.NODE_ENV;
      else process.env.NODE_ENV = priorNodeEnv;
      if (priorField === undefined)
        delete process.env.EASYGAS_FIELD_OPERATIONS_ENABLED;
      else process.env.EASYGAS_FIELD_OPERATIONS_ENABLED = priorField;
    }
    await f.db.query("UPDATE branches SET active=false WHERE id='lagos'");
    await assert.rejects(
      () => f.run("driver", "trip.location.enable", input),
      /active driver branch/,
    );
    await f.db.query("UPDATE branches SET active=true WHERE id='lagos'");
    await f.db.query(
      "INSERT INTO branches(id,name) VALUES('gps-foreign','GPS foreign')",
    );
    await f.db.query(
      "UPDATE driver_trips SET branch_id='gps-foreign' WHERE id=$1",
      [trip.id],
    );
    await assert.rejects(() => f.run("driver", "trip.location.enable", input));
    await f.db.query("UPDATE driver_trips SET branch_id='lagos' WHERE id=$1", [
      trip.id,
    ]);
    await f.db.query("UPDATE driver_trips SET driver_id=$1 WHERE id=$2", [
      f.actors.inventory.id,
      trip.id,
    ]);
    await assert.rejects(
      () => f.run("driver", "trip.location.enable", input),
      /Trip not found/,
    );
    await f.db.query(
      "UPDATE driver_trips SET driver_id=$1,ended_at=now() WHERE id=$2",
      [f.actors.driver.id, trip.id],
    );
    await assert.rejects(
      () => f.run("driver", "trip.location.enable", input),
      /ended/,
    );
    assert.equal(
      (
        await f.db.query(
          "SELECT location_consent FROM driver_trips WHERE id=$1",
          [trip.id],
        )
      ).rows[0].location_consent,
      false,
    );
  } finally {
    await f.db.close?.();
  }
});
