import fs from "node:fs/promises";
import assert from "node:assert/strict";
import path from "node:path";
import os from "node:os";
import { execFile } from "node:child_process";
import { promisify } from "node:util";
import { createHash, randomUUID } from "node:crypto";
const exec = promisify(execFile),
  mode = process.argv[2],
  root = ".data/cod-policy/release/",
  out = "docs/cod-policy/evidence/";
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
  for (const role of ["owner", "manager"]) {
    const cells = credentials.split("\n").find(line => line.includes(role+".qa-ac7e0495@demo.easygas.invalid")).split("|").map(x=>x.trim().replaceAll("`",""));
    const r = await call("", "login", {identifier: cells[2], password: cells[3]});
    assert.equal(r.status,200);sessions[role]=r.data.token;
  }
  assert.deepEqual(await ok("", "status"), {status:"ready",scope:"demo"});
  const before=await ok("owner","settings?scope=lagos"), cod=before.find(s=>s.key==="payment.cod");
  assert.equal(cod.value,false);assert.equal(cod.version,3);assert(cod.propose_roles.includes("owner"));
  const catalogue=await ok("","catalogue?view=homepage");assert.equal(catalogue.codEnabled,false);
  const choices=await ok("owner","checkout.payment-options?branchId=lagos");assert(!choices.methods.includes("cash_on_delivery"));
  report.policy={scope:"lagos",value:cod.value,version:cod.version,adminCanPropose:true,checkoutMethods:choices.methods};
  pass("COD-H-STATE","Canonical Admin setting and public catalogue keep COD off(v3);checkout omits cash and Admin retains proposal authority.");
  const denied=await call("manager","setting.propose",{key:"payment.cod",scope:"lagos",value:true,version:cod.version,reason:"Synthetic forbidden-role probe;must not create a request"});assert.equal(denied.status,403);
  assert.equal((await call("","checkout.payment-options?branchId=lagos")).status,401);
  pass("COD-H-GUARDS","Unauthenticated checkout reads and unauthorised manager policy writes remain denied;COD is never enabled during hosted checks.");
  const after=await ok("owner","settings?scope=lagos");assert.equal(hash(before),hash(after));
  pass("COD-H-PRESERVE","All branch setting values/versions unchanged across read and denied-write checks;no order,stock,payment or custody action submitted.");
  report.status="PASS";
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
