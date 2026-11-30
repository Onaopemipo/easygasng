/** Disposable loopback iOS/office fulfilment acceptance; never deploy this fixture. */
import "next/dist/server/node-environment.js";
import next from "next";
import { createServer } from "node:http";
import { writeFile, mkdir } from "node:fs/promises";
import { setup } from "../tests/helpers/daily-delivery-fixture";
import { hashPassword } from "../apps/web/lib/auth";
import { localSchemaRevision } from "../apps/web/lib/db";
import { lagosDate } from "../packages/business-rules/src/dispatch-centre";
if (process.env.DATABASE_URL || process.env.NODE_ENV === "production")
  throw Error("Disposable loopback only");
const f = await setup();
await f.start();
const order = await f.make();
const iosOrder = await f.make();
await f.db.query("UPDATE orders SET delivery_date=$1 WHERE id=$2", [
  lagosDate(),
  iosOrder.id,
]);
await f.db.query("UPDATE orders SET delivery_date=$1 WHERE id=$2", [
  lagosDate(),
  order.id,
]);
if (process.env.DAILY_QA_ALERTS === "true") {
  const pending = await f.make();
  await f.run("owner", "dispatch.assignToday", {
    orderId: pending.id,
    runId: (await f.summary()).id,
    version: (await f.snapshot(pending.id)).tracking_version,
  });
  const evidence = await f.make();
  await f.assign(evidence);
  await f.arrive(evidence);
  await f.run("driver", "daily.refill.record", {
    orderId: evidence.id,
    version: (await f.snapshot(evidence.id)).tracking_version,
    readings: [{ beforeKg: 10, afterKg: 16 }],
  });
  for (const kg of [50, 35]) {
    const queued = await f.make(kg);
    await f.run("owner", "dispatch.assignToday", {
      orderId: queued.id,
      runId: (await f.summary()).id,
      version: (await f.snapshot(queued.id)).tracking_version,
    });
  }
  // Synthetic elapsed time, not changed immutable measurement history; local QA only.
  globalThis.Date = new Proxy(Date, {
    construct(target, args) {
      return Reflect.construct(
        target,
        args.length ? args : [target.now() + 11 * 60 * 1000],
      );
    },
    get(target, key) {
      return key === "now"
        ? () => target.now() + 11 * 60 * 1000
        : Reflect.get(target, key);
    },
  });
}
for (let n=0;n<9;n++){const extra=await f.make(1);await f.db.query("UPDATE orders SET delivery_date=$1 WHERE id=$2",[lagosDate(),extra.id]);}
const review=await f.make(1);await f.db.query("UPDATE orders SET delivery_date=$1,payment_status='unpaid' WHERE id=$2",[lagosDate(),review.id]);
const password = "Synthetic-fulfilment-QA-only-2026!";
for (const [role, a] of Object.entries(f.actors))
  await f.db.query(
    "UPDATE users SET name=$1,email=$2,password_hash=$3,verified=true WHERE id=$4",
    [
      "Daily QA " + role,
      role + "@fulfilment-qa.example.test",
      hashPassword(password),
      (a as any).id,
    ],
  );
await f.db.query(
  "UPDATE driver_vehicles SET label='QA daily gas van' WHERE id=$1",
  [f.v.id],
);
process.env.APP_URL = "http://127.0.0.1:3198";
process.env.EASYGAS_CLIENT_DEMO = "true";
process.env.EASYGAS_BACKGROUND_JOBS = "false";
process.env.EASYGAS_DRIVER_GALLERY_APPROVED = "true";
delete process.env.EASYGAS_EMAIL_ENABLED;
delete process.env.EASYGAS_WHATSAPP_ENABLED;
(globalThis as any).easygasDb = Promise.resolve(f.db);
(globalThis as any).easygasLocalVersion = localSchemaRevision;
const app = next({
  dev: true,
  webpack: true,
  hostname: "127.0.0.1",
  port: 3198,
  dir: "apps/web",
  conf: {
    distDir: ".next-dispatch-design-qa",
    serverExternalPackages: ["@electric-sql/pglite", "pg"],
  },
});
await app.prepare();
if (process.env.DATABASE_URL) throw Error("Refuse external DB");
await mkdir(".data", { recursive: true });
await writeFile(
  ".data/dispatch-design-qa.json",
  JSON.stringify({
    driverEmail: "driver@fulfilment-qa.example.test",
    ownerEmail: "owner@fulfilment-qa.example.test",
    password,
    orderId: order.id,
    iosOrderId: iosOrder.id,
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
        orders: [await f.snapshot(order.id), await f.snapshot(iosOrder.id)],
        incidents: (
          await f.db.query("SELECT category,target FROM operational_incidents")
        ).rows,
        notifications: (
          await f.db.query(
            "SELECT title,body FROM notifications ORDER BY created_at",
          )
        ).rows,
      }),
    );
    return;
  }
  return app.getRequestHandler()(req, res);
}).listen(3198, "127.0.0.1", () =>
  console.log("Disposable daily fulfilment API/office ready3198"),
);
