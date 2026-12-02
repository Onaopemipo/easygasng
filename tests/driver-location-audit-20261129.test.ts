import test from "node:test";
import assert from "node:assert/strict";
import { setup } from "./helpers/daily-delivery-fixture";
import { id } from "../apps/web/lib/auth";
test("DTRACK29-DAY-REPRO: ordinary daily startup has no consent; GPS sync and a second consented trip remain safely rejected", async () => {
  const f = await setup();
  try {
    await f.start();
    const run = await f.summary();
    const view = await f.call("driver", "driver.location");
    assert.equal(view.trip.id, run.trip_id);
    assert.equal(view.trip.location_consent, false);
    await assert.rejects(
      () =>
        f.run("driver", "trip.sync", {
          tripId: view.trip.id,
          events: [
            {
              id: id(),
              sequence: 1,
              kind: "gps",
              recordedAt: new Date().toISOString(),
              payload: { lat: 6.45, lng: 3.4, accuracy: 15 },
            },
          ],
        }),
      /Location capture is no longer authorised/,
    );
    await assert.rejects(
      () =>
        f.run("driver", "trip.start", {
          vehicleId: f.v.id,
          startOdometer: 10,
          locationConsent: true,
        }),
      /already|active|trip/i,
    );
    assert.equal(
      Number(
        (
          await f.db.query(
            "SELECT count(*) n FROM trip_events WHERE trip_id=$1",
            [view.trip.id],
          )
        ).rows[0].n,
      ),
      0,
    );
  } finally {
    await f.db.close?.();
  }
});
