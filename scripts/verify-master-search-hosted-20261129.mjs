// Existing demo only; read business data, create/revoke only verifier sessions.
import fs from "node:fs/promises";
import assert from "node:assert/strict";
import { createRequire } from "node:module";
const root = "/Users/philipog/Documents/ChatGPT/Easygas Smart Solution",
  stable = "https://easygas-client-demo.vercel.app",
  base = process.env.MSR_BASE || stable,
  stage = process.env.MSR_STAGE || "stable",
  out = "docs/master-search-20261129";
assert(
  base === stable ||
    /^https:\/\/easygas-client-demo-[a-z0-9-]+\.vercel\.app$/.test(base),
);
assert(["candidate", "stable"].includes(stage));
const project =
  base === stable
    ? null
    : JSON.parse(
        await fs.readFile(
          root +
            "/.data/settings-regressions-20261129/demo-project-private.json",
          "utf8",
        ),
      );
const bypass = project ? Object.keys(project.protectionBypass || {})[0] : null;
assert(base === stable || bypass);
const credentials = JSON.parse(
  await fs.readFile(root + "/.data/demo-test-logins-20261110.json", "utf8"),
);
const owner = credentials.accounts.find((x) => x.role === "owner"),
  customer = credentials.accounts.find((x) => x.role === "customer");
let token, other, browser, page;
const report = {
  status: "RUNNING",
  base,
  stage,
  businessWrites: 0,
  cases: [],
  sessionsRevoked: [],
};
const pass = (id, detail) => {
  report.cases.push({ id, status: "PASS", detail });
  console.log("PASS", id, detail);
};
async function request(action, { body, session = token } = {}) {
  if (body !== undefined) assert(["login", "logout"].includes(action));
  return fetch(base + "/api/" + action, {
    method: body === undefined ? "GET" : "POST",
    headers: {
      origin: stable,
      "content-type": "application/json",
      "x-easygas-client": "native",
      ...(session ? { authorization: "Bearer " + session } : {}),
      ...(bypass ? { "x-vercel-protection-bypass": bypass } : {}),
    },
    ...(body === undefined ? {} : { body: JSON.stringify(body) }),
    signal: AbortSignal.timeout(45000),
  });
}
async function api(action, options) {
  const r = await request(action, options);
  assert.equal(r.status, 200, action);
  return r.json();
}
try {
  assert.equal(
    (await request("admin.search?q=gas", { session: null })).status,
    401,
  );
  token = (
    await api("login", {
      body: { email: owner.email, password: owner.password },
      session: null,
    })
  ).token;
  assert(token);
  if (customer) {
    other = (
      await api("login", {
        body: { email: customer.email, password: customer.password },
        session: null,
      })
    ).token;
    assert.equal(
      (await request("admin.search?q=gas", { session: other })).status,
      403,
    );
  }
  pass(
    "MSR29-HOST-AUTH",
    "Anonymous and customer sessions cannot read Admin search",
  );
  const orders = await api("orders"),
    order = orders.find((o) => o.reference);
  assert(order);
  const exact = await api(
    "admin.search?" + new URLSearchParams({ q: order.reference }),
  );
  assert.equal(exact.results[0].id, order.id);
  assert.equal(exact.results[0].href, "/admin/orders?orderId=" + order.id);
  pass(
    "MSR29-HOST-ORDER",
    "Exact persisted order reference ranks first and links to its identity",
  );
  const people = await api("customers.manage");
  await fs.writeFile(
    ".data/msr-host-shape.json",
    JSON.stringify({ keys: Object.keys(people), array: Array.isArray(people) }),
  );
  const candidates = Array.isArray(people)
    ? people
    : people.customers || people.people || [];
  const person =
    candidates.find((p) => p.public_customer_id || p.publicCustomerId) ||
    candidates.find((p) => p.name);
  assert(person, "customer list");
  const query =
    person.public_customer_id || person.publicCustomerId || person.name;
  const found = await api(
    "admin.search?" + new URLSearchParams({ q: "customer: " + query }),
  );
  assert(found.results.some((r) => r.id === person.id));
  await api("customers.detail?id=" + person.id);
  pass(
    "MSR29-HOST-CUSTOMER",
    "Customer lookup and authorised detail read use the same record",
  );
  const task = await api(
    "admin.search?" + new URLSearchParams({ q: "start day" }),
  );
  assert(task.shortcuts.some((r) => r.href === "/admin/deliveries"));
  assert.equal(
    (await request("admin.search?q=gas&branchId=forged")).status,
    400,
  );
  pass(
    "MSR29-HOST-SCOPE",
    "Daily task shortcut works and caller cannot inject branch scope",
  );
  const req = createRequire(
      "/Users/philipog/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/package.json",
    ),
    { chromium } = req("playwright");
  browser = await chromium.launch({
    executablePath:
      "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
    headless: true,
  });
  const context = await browser.newContext({
    viewport: { width: 1440, height: 1000 },
  });
  if (bypass)
    await context.route(base + "/**", (route) =>
      route.continue({
        headers: {
          ...route.request().headers(),
          "x-vercel-protection-bypass": bypass,
        },
      }),
    );
  await context.addCookies([
    {
      name: "easygas_session",
      value: token,
      url: base,
      httpOnly: true,
      sameSite: "Lax",
    },
  ]);
  page = await context.newPage();
  page.setDefaultTimeout(45000);
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await Promise.all([
    page.waitForResponse(
      (r) => new URL(r.url()).pathname === "/api/navigation",
    ),
    page.goto(base + "/admin", { waitUntil: "domcontentloaded" }),
  ]);
  await page
    .getByRole("heading", { name: "Business Overview", exact: true })
    .waitFor();
  const search = page.getByRole("combobox", {
    name: "Search permitted business records",
  });
  for (let n = 0; n < 2; n++) {
    await search.fill(order.reference);
    await page
      .getByRole("option")
      .filter({ hasText: order.reference })
      .first()
      .waitFor();
    await search.press("Enter");
    await page
      .getByRole("dialog")
      .filter({ hasText: order.reference })
      .waitFor();
    await page
      .getByRole("dialog")
      .getByRole("button", { name: /Close/ })
      .first()
      .click();
    await page.getByRole("dialog").waitFor({ state: "hidden" });
  }
  pass(
    "MSR29-HOST-BROWSER",
    "Published search opens and reopens the actual persisted order",
  );
  await search.fill("gas price");
  await page
    .getByRole("option")
    .filter({ hasText: "Open workspace" })
    .first()
    .click();
  await page.waitForURL("**/admin/settings?**");
  assert.equal(new URL(page.url()).searchParams.get("q"), "gas.price_per_kg");
  await page.setViewportSize({ width: 390, height: 844 });
  await page.locator(".workspace-sidebar").waitFor({ state: "hidden" });
  await search.fill("gas price");
  await page.getByRole("option").first().waitFor();
  await page.waitForFunction(
    () => document.documentElement.scrollWidth <= innerWidth,
  );
  await page.screenshot({ path: out + "/" + stage + "-search.png" });
  assert.deepEqual(errors, []);
  pass(
    "MSR29-HOST-PHONE",
    "Published task shortcut and phone layout work without runtime errors",
  );
  report.status = "PASS";
} catch (e) {
  report.status = "FAIL";
  report.error = e.stack;
  throw e;
} finally {
  if (browser) await browser.close();
  for (const session of [token, other].filter(Boolean)) {
    const r = await request("logout", { session, body: {} });
    report.sessionsRevoked.push(r.status);
    assert.equal(r.status, 200);
  }
  report.total = report.cases.length;
  report.passed = report.cases.filter((x) => x.status === "PASS").length;
  report.failed = report.status === "PASS" ? 0 : 1;
  await fs.writeFile(
    out + "/" + stage + "-hosted.json",
    JSON.stringify(report, null, 2) + "\n",
  );
}
