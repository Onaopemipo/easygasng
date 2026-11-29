import fs from "node:fs/promises";
import assert from "node:assert/strict";
import path from "node:path";
import os from "node:os";
import { execFile } from "node:child_process";
import { promisify } from "node:util";
import { createHash, randomUUID } from "node:crypto";
const exec = promisify(execFile),
  mode = process.argv[2],
  root = ".data/reward-customer-selection/release/",
  out = "docs/reward-customer-selection/evidence/";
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
  for (const role of ["owner", "finance", "manager"]) {
    const cells = credentials.split("\n").find(line=>line.includes(role+".qa-ac7e0495@demo.easygas.invalid")).split("|").map(x=>x.trim().replaceAll("`",""));
    const r = await call("", "login", {identifier:cells[2],password:cells[3]});
    assert.equal(r.status,200);sessions[role]=r.data.token;
  }
  const reference="EGC-F67BF504D0CE49B8A9C4ADD61A1EA5D6";
  const query="rewards.customers?scope=lagos&query="+reference;
  const beforeSettings=await ok("owner","settings?scope=lagos"),beforeRewards=await ok("owner","rewards.report?branchId=lagos");
  const result=await ok("owner",query);assert.equal(result.customers.length,1);const c=result.customers[0];assert.equal(c.public_customer_id,reference);assert.equal(c.branch_id,null);assert.equal(result.canAssignBranch,true);
  assert.deepEqual(Object.keys(c).sort(),["id","name","public_customer_id","branch_id","branch_name"].sort());
  const names=await ok("owner","rewards.customers?scope=lagos&query="+encodeURIComponent(c.name));assert(names.customers.some(x=>x.id===c.id));
  pass("RSEL-H-SEARCH","Exact public ID and name search resolve the same active GY account, currently unassigned, with minimal fields and Owner initial-branch assignment available.");
  assert.equal((await call("",query)).status,401);assert.equal((await call("manager",query)).status,403);
  const finance=await ok("finance",query);assert.equal(finance.customers.length,0);assert.equal(finance.canAssignBranch,false);
  assert.equal((await call("owner","rewards.customers",{scope:"lagos",query:reference})).status,405);
  pass("RSEL-H-GUARDS","Authentication, role, Finance branch/initial-assignment restrictions and read-only HTTP method enforced.");
  const setting=beforeSettings.find(x=>x.key==="loyalty.adjustment");
  const beforeApprovals=await ok("owner","approvals");
  const invalid=await call("owner","setting.propose",{key:setting.key,scope:"lagos",version:setting.version,value:{customerId:c.id,customerPublicId:reference,assignBranchId:"wrong-scope",points:100,reason:"Synthetic invalid branch test",evidence:"Synthetic denial only; no credit intended"},reason:"Synthetic wrong-branch denial test"});assert.equal(invalid.status,403);
  assert.equal(hash(beforeApprovals),hash(await ok("owner","approvals")));
  pass("RSEL-H-PROPOSE","A mismatched initial branch is rejected before request creation or customer/points mutation.");
  assert.equal(hash(beforeSettings),hash(await ok("owner","settings?scope=lagos")));
  assert.equal(hash(beforeRewards),hash(await ok("owner","rewards.report?branchId=lagos")));
  assert.deepEqual((await ok("owner","rewards.customers?scope=lagos&customerId="+c.id)).customers,[c]);
  assert.equal(beforeSettings.find(x=>x.key==="payment.cod").value,false);
  report.customer={publicReference:reference,branchBefore:null,branchAfter:null};report.rewardsHash=hash(beforeRewards);report.settingsHash=hash(beforeSettings);
  pass("RSEL-H-PRESERVE","All branch settings, requests and reward balances retained; GY remains branchless. No points credited, branch assigned, cash enabled or real provider action performed.");
  report.status="PASS";report.deploymentId=release.deployment.id;
} finally {
  for (const role of Object.keys(sessions)) await ok(role,"logout",{});
  report.sessionsRevoked=Object.keys(sessions).length;
  await fs.writeFile(out+mode+"-hosted.json",JSON.stringify(report,null,2)+"\n");
}
