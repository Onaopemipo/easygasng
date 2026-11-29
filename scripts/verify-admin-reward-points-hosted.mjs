import fs from "node:fs/promises";
import assert from "node:assert/strict";
import path from "node:path";
import os from "node:os";
import { execFile } from "node:child_process";
import { promisify } from "node:util";
import { createHash, randomUUID } from "node:crypto";
const exec = promisify(execFile),
  mode = process.argv[2],
  root = ".data/admin-reward-points/release/",
  out = "docs/admin-reward-points/evidence/";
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
 let ownerPassword;
 for(const role of ["owner","finance","manager"]){const cells=credentials.split("\n").find(line=>line.includes(role+".qa-ac7e0495@demo.easygas.invalid")).split("|").map(x=>x.trim().replaceAll("`",""));const r=await call("","login",{identifier:cells[2],password:cells[3]});assert.equal(r.status,200);sessions[role]=r.data.token;if(role==="owner")ownerPassword=cells[3];}
 await ok("owner","reauth",{password:ownerPassword});
 const settings=await ok("owner","settings?scope=lagos"),def=settings.find(x=>x.key==="loyalty.adjustment");assert.equal(def.admin_reward_add,true);assert.equal(def.risk,4);assert.deepEqual(def.required_roles,["owner","finance"]);const finance=(await ok("finance","settings?scope=lagos")).find(x=>x.key==="loyalty.adjustment");assert.equal(finance.admin_reward_add,false);assert.equal(settings.find(x=>x.key==="payment.cod").value,false);
 pass("RADD-H-METADATA","Owner/Admin direct addition is advertised; Finance and legacy reversal approval definition remain protected, COD stays off.");
 const ref="EGC-F67BF504D0CE49B8A9C4ADD61A1EA5D6",c=(await ok("owner","rewards.customers?scope=lagos&query="+ref)).customers[0];assert(c);assert.equal(c.branch_id,null);const requests=await ok("owner","approvals"),balances=await ok("owner","rewards.report");
 const payload={operationKey:randomUUID(),scope:"lagos",value:{customerId:c.id,customerPublicId:ref,assignBranchId:"lagos",points:100,reason:"Synthetic denial probe only",evidence:"No points or branch change intended"},reason:"Synthetic hosted guard check"};
 assert.equal((await call("","rewards.add",payload)).status,401);for(const role of ["finance","manager"])assert.equal((await call(role,"rewards.add",payload)).status,403);
 assert.equal((await call("owner","rewards.add")).status,405);assert.equal((await call("owner","rewards.add.operation",{key:randomUUID()})).status,405);
 pass("RADD-H-AUTH","Unauthenticated and non-Admin additions and wrong HTTP methods remain denied.");
 for(const points of [0,-1,0.5])assert.equal((await call("owner","rewards.add",{...payload,operationKey:randomUUID(),value:{...payload.value,points}})).status,400);
 assert.equal((await call("owner","rewards.add",{...payload,operationKey:randomUUID(),value:{...payload.value,assignBranchId:"wrong-scope"}})).status,403);
 assert.equal((await ok("owner","rewards.add.operation?key="+payload.operationKey)).status,"NOT_FOUND");
 pass("RADD-H-INPUTS","Zero, reversal, fractional and mismatched branch requests fail without any points entry; owned outcome recovery is available.");
 assert.equal(hash(requests),hash(await ok("owner","approvals")));assert.equal(hash(balances),hash(await ok("owner","rewards.report")));assert.equal(hash(settings),hash(await ok("owner","settings?scope=lagos")));assert.deepEqual((await ok("owner","rewards.customers?scope=lagos&customerId="+c.id)).customers,[c]);
 report.customer={publicReference:ref,branchBefore:null,branchAfter:null};report.rewardsHash=hash(balances);report.settingsHash=hash(settings);
 pass("RADD-H-PRESERVE","GY branch, every reward balance, approval request and branch setting remain unchanged; no successful hosted addition submitted.");
 report.status="PASS";report.deploymentId=release.deployment.id;
} finally {for(const role of Object.keys(sessions))await ok(role,"logout",{});report.sessionsRevoked=Object.keys(sessions).length;await fs.writeFile(out+mode+"-hosted.json",JSON.stringify(report,null,2)+"\n");}
