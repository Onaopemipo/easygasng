import test from "node:test";
import assert from "node:assert/strict";
import { Pool } from "pg";
import { createDatabase } from "../apps/web/lib/db";
import { setup } from "./helpers/daily-delivery-fixture";
import { id } from "../apps/web/lib/auth";
test(
  "DAYGPS-PG: concurrent consent is versioned once under real PostgreSQL and restricted driver GPS reaches office",
  {
    skip:
      !process.env.EASYGAS_TEST_POSTGRES_URL &&
      "Explicit disposable PostgreSQL required",
  },
  async () => {
    const url = new URL(process.env.EASYGAS_TEST_POSTGRES_URL!);
    assert(
      ["localhost", "127.0.0.1"].includes(url.hostname) &&
        url.pathname.startsWith("/easygas_test") &&
        !process.env.DATABASE_URL,
    );
    const adminURL = new URL(url);
    adminURL.pathname = "/postgres";
    const admin = new Pool({ connectionString: String(adminURL) });
    const name = "easygas_gps_fix_" + Date.now();
    await admin.query("CREATE DATABASE " + name);
    url.pathname = "/" + name;
    process.env.DATABASE_URL = String(url);
    process.env.NODE_ENV = "test";
    const db = await createDatabase();
    try {
      const f = await setup(db);
      await f.start();
      const { trip } = await f.call("driver", "driver.location");
      const a = {
          tripId: trip.id,
          version: Number(trip.version),
          consent: true,
          operationKey: id(),
        },
        b = { ...a, operationKey: id() };
      const results = await Promise.allSettled([
        f.call("driver", "trip.location.enable", a),
        f.call("driver", "trip.location.enable", b),
      ]);
      assert.equal(results.filter((r) => r.status === "fulfilled").length, 1);
      assert.equal(results.filter((r) => r.status === "rejected").length, 1);
      const winner = results[0].status === "fulfilled" ? a : b;
      assert((await f.call("driver", "trip.location.enable", winner)).replayed);
      const current = (await f.call("driver", "driver.location")).trip;
      await f.run("driver", "trip.sync", {
        tripId: trip.id,
        events: [
          {
            id: id(),
            sequence: current.nextSequence,
            kind: "gps",
            recordedAt: new Date().toISOString(),
            payload: { lat: 6.4501, lng: 3.4001, accuracy: 5 },
          },
        ],
      });
      assert.equal(
        (await f.call("owner", "fleet.summary")).trips.find(
          (t: any) => t.id === trip.id,
        ).location.lastKnown.lat,
        6.4501,
      );
    } finally {
      await db.close?.();
      await admin.query("DROP DATABASE " + name);
      await admin.end();
    }
  },
);
