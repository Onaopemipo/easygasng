import fs from "node:fs/promises";
import assert from "node:assert/strict";
import path from "node:path";
import os from "node:os";
import { execFile } from "node:child_process";
import { promisify } from "node:util";
import { createHash, randomUUID } from "node:crypto";
const exec = promisify(execFile),
  mode = process.argv[2],
  root = ".data/dispatch-lpg-access-release/",
  out = "docs/dispatch-lpg-access/evidence/";
assert(["candidate", "stable"].includes(mode));
const release = JSON.parse(await fs.readFile(root + "deploy.json", "utf8"));
const base =
  mode === "stable"
    ? "https://easygas-client-demo.vercel.app"
    : release.deployment.url;
const credentials = await fs.readFile(
  ".data/demo-staff-logins-qa-ac7e0495.md",
  "utf8",
);
const sessions = {};
const report = { mode, base, checks: [], businessWrites: 0, status: "RUNNING" };
const pass = (id, detail) => {
  report.checks.push({ id, status: "PASS", detail });
  console.log("PASS " + id + ": " + detail);
};
async function transport(route, options) {
  if (mode === "stable")
    return fetch(base + route, {
      ...options,
      signal: AbortSignal.timeout(45000),
    });
  const tmp = await fs.mkdtemp(
    path.join(os.tmpdir(), "easygas-order-lpg-probe-"),
  );
  try {
    const output = path.join(tmp, "response"),
      config = path.join(tmp, "request.cfg");
    const lines = [
      "silent",
      "show-error",
      "max-time = 45",
      "request = " + JSON.stringify(options.method),
      "output = " + JSON.stringify(output),
      'write-out = "%{http_code}"',
    ];
    for (const [k, v] of Object.entries(options.headers))
      lines.push("header = " + JSON.stringify(k + ": " + v));
    if (options.body) {
      await fs.writeFile(path.join(tmp, "body"), options.body, { mode: 0o600 });
      lines.push(
        "data-binary = " + JSON.stringify("@" + path.join(tmp, "body")),
      );
    }
    await fs.writeFile(config, lines.join("\n") + "\n", { mode: 0o600 });
    const result = await exec(
      "vercel",
      [
        "curl",
        route,
        "--deployment",
        base,
        "--scope",
        "onaopemipos-projects",
        "--",
        "--config",
        config,
      ],
      { cwd: path.resolve(root + "source"), timeout: 60000, maxBuffer: 10000 },
    );
    const body = await fs.readFile(output, "utf8");
    return {
      status: Number(result.stdout.trim().match(/(\d{3})$/)?.[1]),
      text: async () => body,
    };
  } finally {
    await fs.rm(tmp, { recursive: true, force: true });
  }
}
async function call(role, action, input) {
  const r = await transport("/api/" + action, {
    method: input === undefined ? "GET" : "POST",
    headers: {
      origin: "https://easygas-client-demo.vercel.app",
      "content-type": "application/json",
      "x-easygas-client": "native",
      ...(sessions[role] ? { authorization: "Bearer " + sessions[role] } : {}),
    },
    ...(input === undefined ? {} : { body: JSON.stringify(input) }),
  });
  return { status: r.status, data: JSON.parse(await r.text()) };
}
async function ok(role, action, input) {
  const r = await call(role, action, input);
  assert.equal(r.status, 200, role + " " + action + ": " + r.status);
  return r.data;
}
const canonical = (v) =>
  Array.isArray(v)
    ? v.map(canonical)
    : v && typeof v === "object"
      ? Object.fromEntries(
          Object.entries(v)
            .filter(
              ([k]) =>
                ![
                  "checkedAt",
                  "asOf",
                  "generatedAt",
                  "observedAt",
                  "serverTime",
                  "driver_last_seen_at",
                ].includes(k),
            )
            .sort(([a], [b]) => a.localeCompare(b))
            .map(([k, v]) => [k, canonical(v)]),
        )
      : v;
const hash = (v) =>
  createHash("sha256")
    .update(JSON.stringify(canonical(v)))
    .digest("hex");
async function snapshot() {
  const result = {};
  for (const action of [
    "orders",
    "bookings",
    "inventory",
    "finance.ledger",
    "fleet.summary",
    "bulk.summary",
  ]) {
    const data = await ok("owner", action);
    result[action] = hash(
      action === "fleet.summary"
        ? {
            vehicles: data.vehicles,
            trips: data.trips.map((t) =>
              Object.fromEntries(
                ["id", "driver_id", "vehicle_id", "ended_at", "version"].map(
                  (k) => [k, t[k]],
                ),
              ),
            ),
          }
        : data,
    );
  }
  return result;
}
try {
  for (const role of ["owner", "driver", "manager"]) {
    const row = credentials
      .split("\n")
      .find((line) =>
        line.includes(role + ".qa-ac7e0495@demo.easygas.invalid"),
      );
    assert(row, "Credential row missing");
    const parts = row.split("|").map((v) => v.trim().replaceAll("`", ""));
    const email = parts.find(
        (v) => v === role + ".qa-ac7e0495@demo.easygas.invalid",
      ),
      password = parts.find((v) => v.startsWith("Eg!"));
    assert(email && password, "Credential fields missing");
    const r = await call("", "login", { identifier: email, password });
    assert.equal(r.status, 200);
    sessions[role] = r.data.token;
    if (role === "owner") await ok(role, "reauth", { password });
  }
  assert.deepEqual(await ok("", "status"), { status: "ready", scope: "demo" });
  assert.equal(
    (await ok("owner", "production.readiness")).recommendation,
    "NO-GO",
  );
  pass("LPGACCESS-H-READY", "Demo ready; production NO-GO retained.");
  const before = await snapshot();
  const orders = await ok("owner", "orders"),
    order = orders.find((o) => o.reference === "EG-2026-75ADFA5D");
  assert(order, "Reported order missing");
  const scoped = await ok("owner", "bulk.summary?orderId=" + order.id);
  assert.equal(scoped.orderId, order.id);
  assert.equal(scoped.orderVersion, Number(order.tracking_version));
  assert(
    scoped.currentTrip,
    "Assigned driver needs the existing trip for this acceptance check",
  );
  assert.equal(scoped.currentTrip.driver_id, order.driver_id);
  assert.equal(scoped.currentTrip.branch_id, order.branch_id);
  assert(scoped.orders.every((o) => o.id === order.id));
  assert(
    scoped.meters.every((m) => m.vehicle_id === scoped.currentTrip.vehicle_id),
  );
  assert(scoped.loads.every((l) => l.trip_id === scoped.currentTrip.id));
  const driver = await ok("driver", "me");
  if (driver.user.id === order.driver_id) {
    const own = await ok("driver", "bulk.summary?orderId=" + order.id);
    assert.deepEqual(own.meters, []);
  }
  report.context = {
    orderId: order.id,
    reference: order.reference,
    version: scoped.orderVersion,
    tripId: scoped.currentTrip.id,
    vehicle: scoped.currentTrip.label,
    meterCount: scoped.meters.length,
    loadCount: scoped.loads.length,
  };
  pass(
    "LPGACCESS-H-CONTEXT",
    "Reported order resolves only its current trip, vehicle meters and allocation/load; driver meter evidence remains restricted.",
  );
  const unknown = randomUUID();
  assert.equal(
    (await call("", "bulk.summary?orderId=" + order.id)).status,
    401,
  );
  assert.equal(
    (await call("owner", "bulk.summary?orderId=malformed")).status,
    400,
  );
  assert.equal(
    (await call("owner", "bulk.summary?orderId=" + unknown)).status,
    404,
  );
  const context = { orderId: unknown, tripId: unknown, version: 0 };
  const renewal = {
    meterId: unknown,
    expectedCalibrationExpiresAt: "2026-01-01T00:00:00Z",
    expectedCalibrationReference: "Nonexistent probe only",
    calibrationReference: "Nonexistent synthetic denial probe only",
    calibrationExpiresAt: "2027-01-01T00:00:00Z",
    reason: "Nonexistent synthetic denial probe only",
    orderContext: context,
    operationKey: randomUUID(),
  };
  assert.equal(
    (await call("owner", "bulk.meter.recalibrate", renewal)).status,
    404,
  );
  assert.equal(
    (
      await call("owner", "bulk.load.issue", {
        tripId: unknown,
        meterId: unknown,
        grams: 1,
        meterReadingGrams: 0,
        orderIds: [unknown],
        orderContext: context,
        reason: "Nonexistent synthetic denial probe only",
        operationKey: randomUUID(),
      })
    ).status,
    404,
  );
  assert.equal(
    (
      await call("driver", "bulk.meter.recalibrate", {
        ...renewal,
        operationKey: randomUUID(),
      })
    ).status,
    403,
  );
  pass(
    "LPGACCESS-H-GUARDS",
    "Optional order binding is accepted to nonexistent-record rejection; malformed, anonymous and lower-role requests fail without changing any actual meter or load.",
  );
  const manager = await ok("manager", "me");
  assert.equal(manager.user.role, "manager");
  const managed = await ok("manager", "bulk.summary");
  assert.deepEqual(managed.meters, []);
  assert(managed.orders.some(o => o.id === order.id && o.branch_id === scoped.currentTrip.branch_id));
  assert.equal((await call("manager", "bulk.meter.recalibrate", {...renewal, operationKey: randomUUID()})).status, 403);
  assert.equal((await call("manager", "bulk.load.issue", {tripId: unknown, meterId: unknown, grams: 1, meterReadingGrams: 0, orderIds: [unknown], reason: "Nonexistent denial probe only", operationKey: randomUUID()})).status, 403);
  pass("LPGACCESS-H-MANAGER", "Reported Service Manager retains branch-scoped read-only orders/custody; calibration and loading remain403 with no new privileges.");
  const after = await snapshot();
  assert.deepEqual(after, before);
  report.snapshotHashes = after;
  pass(
    "LPGACCESS-H-PRESERVE",
    "Orders, bookings, inventory, ledger, fleet and LPG custody unchanged across verification.",
  );
  report.status = "PASS";
} catch (e) {
  report.status = "FAIL";
  report.error = e.message;
  console.error(e.message);
  process.exitCode = 1;
} finally {
  for (const role of Object.keys(sessions)) {
    try {
      assert.equal((await call(role, "logout", {})).status, 200);
      assert.equal((await call(role, "me")).status, 401);
    } catch (e) {
      report.status = "FAIL";
      report.cleanupError = e.message;
      process.exitCode = 1;
    }
    delete sessions[role];
  }
  report.ownSessionsRevoked = true;
  report.finishedAt = new Date().toISOString();
  await fs.writeFile(
    out + mode + "-hosted.json",
    JSON.stringify(report, null, 2) + "\n",
  );
}
