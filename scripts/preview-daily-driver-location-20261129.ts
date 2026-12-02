/** Disposable loopback iOS/office GPS acceptance; never deploy this fixture. */
import "next/dist/server/node-environment.js";
import next from "next";
import { createServer } from "node:http";
import { writeFile } from "node:fs/promises";
import { setup } from "../tests/helpers/daily-delivery-fixture";
import { hashPassword } from "../apps/web/lib/auth";
import { localSchemaRevision } from "../apps/web/lib/db";
import { lagosDate } from "../packages/business-rules/src/dispatch-centre";
if (process.env.DATABASE_URL || process.env.NODE_ENV === "production")
  throw Error("Disposable loopback only");
const f = await setup();
await f.start();
const order = await f.make();
await f.assign(order);
await f.db.query("UPDATE orders SET delivery_date=$1 WHERE id=$2", [
  lagosDate(),
  order.id,
]);
const password = "Synthetic-location-QA-only-2026!";
for (const [role, a] of Object.entries(f.actors))
  await f.db.query(
    "UPDATE users SET name=$1,email=$2,password_hash=$3,verified=true WHERE id=$4",
    [
      "GPS QA " + role,
      role + "@location-qa.example.test",
      hashPassword(password),
      (a as any).id,
    ],
  );
await f.db.query(
  "UPDATE driver_vehicles SET label='QA daily van — simulated GPS' WHERE id=$1",
  [f.v.id],
);
process.env.APP_URL = "http://127.0.0.1:3196";
process.env.EASYGAS_CLIENT_DEMO = "true";
process.env.EASYGAS_BACKGROUND_JOBS = "false";
delete process.env.EASYGAS_EMAIL_ENABLED;
delete process.env.EASYGAS_WHATSAPP_ENABLED;
(globalThis as any).easygasDb = Promise.resolve(f.db);
(globalThis as any).easygasLocalVersion = localSchemaRevision;
const app = next({
  dev: true,
  webpack: true,
  hostname: "127.0.0.1",
  port: 3196,
  dir: "apps/web",
  conf: {
    distDir: ".next-gps-qa",
    serverExternalPackages: ["@electric-sql/pglite", "pg"],
  },
});
await app.prepare();
if (process.env.DATABASE_URL) throw Error("Refuse external DB");
await writeFile(
  ".data/gps-qa.json",
  JSON.stringify({
    driverEmail: "driver@location-qa.example.test",
    ownerEmail: "owner@location-qa.example.test",
    password,
    orderId: order.id,
    driverId: f.actors.driver.id,
    ownerToken: f.actors.owner.token,
  }),
  { mode: 0o600 },
);
createServer(async (req, res) => {
  const url = new URL(req.url || "/", process.env.APP_URL);
  if (url.pathname === "/qa/state") {
    res.setHeader("Content-Type", "application/json");
    res.setHeader("Cache-Control", "no-store");
    res.end(
      JSON.stringify({
        day: await f.summary(),
        own: await f.call("driver", "driver.location"),
        fleet: await f.call("owner", "fleet.summary"),
        eventCount: Number(
          (
            await f.db.query(
              "SELECT count(*) n FROM trip_events WHERE kind='gps'",
            )
          ).rows[0].n,
        ),
      }),
    );
    return;
  }
  return app.getRequestHandler()(req, res);
}).listen(3196, "127.0.0.1", () =>
  console.log("Disposable daily GPS API/office ready3196"),
);
