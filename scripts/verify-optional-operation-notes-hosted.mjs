import fs from "node:fs/promises";
import assert from "node:assert/strict";
import path from "node:path";
import os from "node:os";
import { execFile } from "node:child_process";
import { promisify } from "node:util";
import { createHash, randomUUID } from "node:crypto";
const exec = promisify(execFile),
  mode = process.argv[2],
  root = ".data/optional-operation-notes-release/",
  out = "docs/optional-operation-notes/evidence/";
assert(["candidate", "stable"].includes(mode));
const release = JSON.parse(
  await fs.readFile(root + "scoped-deploy.json", "utf8"),
);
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
  const tmp = await fs.mkdtemp(path.join(os.tmpdir(), "easygas-note-probe-"));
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
  for (const role of ["owner", "driver"]) {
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
  }
  assert.deepEqual(await ok("", "status"), { status: "ready", scope: "demo" });
  assert.equal(
    (await ok("owner", "production.readiness")).recommendation,
    "NO-GO",
  );
  pass("ONOTE-H-READY", "Demo ready; production NO-GO retained.");
  const before = await snapshot();
  const unknown = randomUUID(),
    driver = (await ok("driver", "me")).user.id;
  for (const note of [undefined, "", "  ", "x"]) {
    const payload = {
      id: unknown,
      status: "accepted",
      version: 0,
      operationKey: randomUUID(),
      ...(note === undefined ? {} : { note }),
    };
    assert.equal(
      (await call("owner", "order.transition", payload)).status,
      404,
    );
  }
  assert.equal(
    (
      await call("owner", "dispatch.assign", {
        orderId: unknown,
        driverId: driver,
        version: 0,
        operationKey: randomUUID(),
      })
    ).status,
    404,
  );
  for (const action of ["delivery.pickup", "delivery.arrived"])
    assert.equal(
      (
        await call("driver", action, {
          orderId: unknown,
          version: 0,
          operationKey: randomUUID(),
          ...(action === "delivery.pickup"
            ? { manifest: { items: [], serials: [], gas: [] } }
            : {}),
        })
      ).status,
      404,
    );
  assert.equal(
    (await call("owner", "pos.close", { shiftId: unknown, countedKobo: 0 }))
      .status,
    404,
  );
  pass(
    "ONOTE-H-OPTIONAL",
    "Omitted/blank/whitespace/short normal notes pass validation to canonical nonexistent-record rejection; no real order or shift changed.",
  );
  assert.equal(
    (
      await call("owner", "order.transition", {
        id: unknown,
        status: "cancelled",
        version: 0,
        operationKey: randomUUID(),
      })
    ).status,
    400,
  );
  assert.equal(
    (
      await call("owner", "order.transition", {
        id: unknown,
        status: "delivery_failed",
        failureReason: "other",
        version: 0,
        operationKey: randomUUID(),
        note: " ",
      })
    ).status,
    400,
  );
  assert.equal(
    (
      await call("owner", "dispatch.reassign", {
        orderId: unknown,
        driverId: driver,
        version: 0,
        operationKey: randomUUID(),
      })
    ).status,
    400,
  );
  assert.equal(
    (
      await call("", "order.transition", {
        id: unknown,
        status: "accepted",
        version: 0,
        operationKey: randomUUID(),
      })
    ).status,
    401,
  );
  assert.equal(
    (
      await call("driver", "dispatch.assign", {
        orderId: unknown,
        driverId: driver,
        version: 0,
        operationKey: randomUUID(),
      })
    ).status,
    403,
  );
  pass(
    "ONOTE-H-GUARDS",
    "Cancellation/failure/reassignment reasons, authentication and lower-role assignment denials retained.",
  );
  const after = await snapshot();
  assert.deepEqual(after, before);
  report.snapshotHashes = after;
  pass(
    "ONOTE-H-PRESERVE",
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
