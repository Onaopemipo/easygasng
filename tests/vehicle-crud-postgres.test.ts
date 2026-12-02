import test from "node:test";
import assert from "node:assert/strict";
import { Pool } from "pg";
import { migrate, type DB } from "../apps/web/lib/db";
import { fixture } from "./helpers/order-tracking-fixture";
import { id } from "../apps/web/lib/auth";
const enabled =
  process.env.EASYGAS_ENABLE_LOCAL_PG_TESTS === "yes" &&
  !!process.env.EASYGAS_TEST_POSTGRES_URL;
test(
  "VEH30-PG: concurrent edits cannot overwrite revisions and start-versus-delete keeps vehicle availability consistent",
  {
    skip: enabled
      ? false
      : "Requires an explicitly enabled isolated local PostgreSQL test database.",
  },
  async () => {
    const url = new URL(process.env.EASYGAS_TEST_POSTGRES_URL!);
    if (
      !["localhost", "127.0.0.1", "[::1]"].includes(url.hostname) ||
      !url.pathname.startsWith("/easygas_test") ||
      process.env.DATABASE_URL
    )
      throw Error("Only disposable local PostgreSQL is permitted.");
    const schema = "easygas_test_" + id().replaceAll("-", ""),
      admin = new Pool({ connectionString: url.toString(), max: 1 });
    await admin.query(`CREATE SCHEMA ${schema}`);
    const pool = new Pool({
      connectionString: url.toString(),
      max: 4,
      options: `-c search_path=${schema},pg_catalog`,
    });
    const db: DB = {
      query: async (q, p) => (await pool.query(q, p)) as any,
      exec: (q) => pool.query(q),
      transaction: async (fn) => {
        const c = await pool.connect();
        try {
          await c.query("BEGIN");
          const result = await fn({
            query: async (q, p) => (await c.query(q, p)) as any,
            exec: (q) => c.query(q),
          });
          await c.query("COMMIT");
          return result;
        } catch (e) {
          await c.query("ROLLBACK");
          throw e;
        } finally {
          c.release();
        }
      },
    };
    try {
      await migrate(db);
      const f = await fixture(db);
      process.env.EASYGAS_FIELD_OPERATIONS_ENABLED = "true";
      await f.call("owner", "reauth", {
        password: "Tracking-fixture-only-123!",
      });
      const run = (action: string, input: any) =>
        f.call("owner", action, { ...input, operationKey: id() });
      const get = async (vid: string) =>
        (await f.call("owner", "fleet.summary")).vehicles.find(
          (v: any) => v.id === vid,
        );
      const made = await run("fleet.vehicle.create", {
        branchId: "lagos",
        label: "SANDBOX concurrent vehicle",
        capacityGrams: 30000,
        lpgSuitable: true,
      });
      const v = await get(made.id);
      const edit = {
        vehicleId: v.id,
        editToken: v.editToken,
        label: v.label,
        capacityGrams: 30000,
        lpgSuitable: true,
        active: true,
      };
      const both = await Promise.allSettled([
        run("fleet.vehicle.update", { ...edit, label: "SANDBOX concurrent A" }),
        run("fleet.vehicle.update", { ...edit, label: "SANDBOX concurrent B" }),
      ]);
      assert.equal(both.filter((r) => r.status === "fulfilled").length, 1);
      assert.equal(
        (both.find((r) => r.status === "rejected") as PromiseRejectedResult)
          .reason.code,
        "VEHICLE_CHANGED",
      );
      const cur = await get(v.id);
      const race = await Promise.allSettled([
        run("fleet.vehicle.delete", {
          vehicleId: v.id,
          editToken: cur.editToken,
        }),
        f.call("driver", "trip.start", {
          vehicleId: v.id,
          startOdometer: 10,
          locationConsent: false,
          operationKey: id(),
        }),
      ]);
      assert.equal(race.filter((r) => r.status === "fulfilled").length, 1);
      const vehicle = await get(v.id),
        trips = (
          await db.query(
            "SELECT id FROM driver_trips WHERE vehicle_id=$1 AND ended_at IS NULL",
            [v.id],
          )
        ).rows;
      assert.equal(trips.length, vehicle.active ? 1 : 0);
      assert.equal(
        Number(
          (
            await db.query(
              "SELECT count(*) n FROM audit_events WHERE target=$1 AND action='fleet.vehicle.update'",
              [v.id],
            )
          ).rows[0].n,
        ),
        1,
      );
    } finally {
      await pool.end();
      await admin.query(`DROP SCHEMA ${schema} CASCADE`);
      await admin.end();
    }
  },
);
