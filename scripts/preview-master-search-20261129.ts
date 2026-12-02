import "next/dist/server/node-environment.js";
import next from "next";
import { createServer } from "node:http";
import { writeFile } from "node:fs/promises";
import { fixture } from "../tests/helpers/order-tracking-fixture";
import { hashPassword, id } from "../apps/web/lib/auth";
import { localSchemaRevision } from "../apps/web/lib/db";
if (process.env.DATABASE_URL || process.env.NODE_ENV === "production")
  throw Error("Disposable loopback only");
const f = await fixture();
const password = "Synthetic-master-search-" + id();
for (const [role, a] of Object.entries(f.actors) as any[])
  await f.db.query(
    "UPDATE users SET name=$1,email=$2,password_hash=$3,verified=true WHERE id=$4",
    [
      role === "customer" ? "Ada Search" : "Master Search " + role,
      role + "@master-search.example.test",
      hashPassword(password),
      a.id,
    ],
  );
await f.db.query(
  "UPDATE users SET contact_phone='+2348031234567' WHERE id=$1",
  [f.actors.customer.id],
);
const order = await f.make();
await f.db.query(
  "UPDATE orders SET created_at=now()-interval '5 days' WHERE id=$1",
  [order.id],
);
await f.db.query(
  `INSERT INTO orders SELECT (jsonb_populate_record(null::orders,to_jsonb(o)||jsonb_build_object('id',gen_random_uuid()::text,'reference','MSR-NEW-'||i,'idempotency_key',gen_random_uuid()::text,'created_at',now()))).* FROM orders o CROSS JOIN generate_series(1,205)i WHERE o.id=$1`,
  [order.id],
);
await f.db.query(
  "UPDATE products SET name='Master search hose',sku='MSR-HOSE' WHERE id='hose'",
);
const cylinder = id();
await f.db.query(
  "INSERT INTO cylinders(id,branch_id,serial,size_kg,ownership,status,test_due) VALUES($1,'lagos','MSR-CYL-001',6,'company','empty','2030-01-01')",
  [cylinder],
);
const publicId = (
  await f.db.query("SELECT public_customer_id FROM users WHERE id=$1", [
    f.actors.customer.id,
  ])
).rows[0].public_customer_id;
(globalThis as any).easygasDb = Promise.resolve(f.db);
(globalThis as any).easygasLocalVersion = localSchemaRevision;
process.env.APP_URL = "http://127.0.0.1:3194";
process.env.EASYGAS_CLIENT_DEMO = "true";
process.env.EASYGAS_BACKGROUND_JOBS = "false";
delete process.env.EASYGAS_EMAIL_ENABLED;
delete process.env.EASYGAS_WHATSAPP_ENABLED;
const app = next({
  dev: true,
  webpack: true,
  hostname: "127.0.0.1",
  port: 3194,
  dir: "apps/web",
  conf: {
    distDir: ".next-master-search",
    serverExternalPackages: ["@electric-sql/pglite", "pg"],
  },
});
await app.prepare();
if (process.env.DATABASE_URL) throw Error("Refuse external database");
await writeFile(
  ".data/master-search-qa.json",
  JSON.stringify({
    email: "owner@master-search.example.test",
    password,
    orderId: order.id,
    reference: order.reference,
    customerId: f.actors.customer.id,
    publicId,
    staffId: f.actors.driver.id,
    staffName: "Master Search driver",
    cylinder,
  }),
  { mode: 0o600 },
);
createServer(app.getRequestHandler()).listen(3194, "127.0.0.1", () =>
  console.log("Synthetic master-search preview ready3194"),
);
