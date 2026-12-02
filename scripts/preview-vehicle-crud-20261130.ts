/** Disposable loopback fixture only. Never deploy or connect a real database. */
import "next/dist/server/node-environment.js";
import next from "next";
import { createServer } from "node:http";
import { writeFile, mkdir } from "node:fs/promises";
import { setup } from "../tests/helpers/daily-delivery-fixture";
import { hashPassword } from "../apps/web/lib/auth";
import { localSchemaRevision } from "../apps/web/lib/db";
if (process.env.DATABASE_URL || process.env.NODE_ENV === "production")
  throw Error("Local fixture only");
const f = await setup();
await f.start();
const password = "Vehicle-local-qa-123!";
for (const [role, a] of Object.entries(f.actors))
  await f.db.query(
    "UPDATE users SET name=$1,email=$2,password_hash=$3 WHERE id=$4",
    [
      `SANDBOX ${role}`,
      role + "@vehicle-qa.example.test",
      hashPassword(password),
      (a as any).id,
    ],
  );
process.env.APP_URL = "http://127.0.0.1:3199";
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
  port: 3199,
  dir: "apps/web",
  conf: {
    distDir: ".next-vehicle-crud-qa",
    serverExternalPackages: ["@electric-sql/pglite", "pg"],
  },
});
await app.prepare();
await mkdir(".data", { recursive: true });
await writeFile(
  ".data/vehicle-qa.json",
  JSON.stringify({
    ownerEmail: "owner@vehicle-qa.example.test",
    password,
    ownerToken: f.actors.owner.token,
  }),
  { mode: 0o600 },
);
createServer(async (req, res) => {
  if (req.url === "/qa/state") {
    res.setHeader("Content-Type", "application/json");
    res.end(
      JSON.stringify({
        vehicles: (
          await f.db.query("SELECT * FROM driver_vehicles ORDER BY label")
        ).rows,
        audit: (
          await f.db.query(
            "SELECT action,target,detail FROM audit_events WHERE action LIKE 'fleet.vehicle.%'",
          )
        ).rows,
        day: await f.summary(),
      }),
    );
    return;
  }
  return app.getRequestHandler()(req, res);
}).listen(3199, "127.0.0.1", () => console.log("Vehicle QA ready3199"));
