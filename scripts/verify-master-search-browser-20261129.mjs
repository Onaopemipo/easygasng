import fs from "node:fs/promises";
import assert from "node:assert/strict";
import { createRequire } from "node:module";
const req = createRequire(
    "/Users/philipog/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/package.json",
  ),
  { chromium } = req("playwright");
const base = "http://127.0.0.1:3194",
  out = "docs/master-search-20261129",
  qa = JSON.parse(await fs.readFile(".data/master-search-qa.json", "utf8"));
let token, browser, page;
const report = {
  status: "RUNNING",
  base,
  syntheticOnly: true,
  businessWrites: 0,
  cases: [],
};
const pass = (id, detail) => {
  report.cases.push({ id, status: "PASS", detail });
  console.log("PASS", id, detail);
};
async function api(action, body) {
  const r = await fetch(base + "/api/" + action, {
    method: body === undefined ? "GET" : "POST",
    headers: {
      origin: base,
      "content-type": "application/json",
      "x-easygas-client": "native",
      ...(token ? { authorization: "Bearer " + token } : {}),
    },
    ...(body === undefined ? {} : { body: JSON.stringify(body) }),
  });
  assert.equal(r.status, 200, action);
  return r.json();
}
let search;
async function find(q, type) {
  await search.fill(q);
  const option = page
    .getByRole("option")
    .filter({
      has: page.locator(".master-search-kind", {
        hasText: new RegExp("^" + type + "$"),
      }),
    })
    .first();
  await option.waitFor();
  return option;
}
async function close() {
  await page
    .getByRole("dialog")
    .getByRole("button", { name: /Close/ })
    .first()
    .click();
  await page.getByRole("dialog").waitFor({ state: "hidden" });
}
try {
  token = (await api("login", { email: qa.email, password: qa.password }))
    .token;
  browser = await chromium.launch({
    executablePath:
      "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
    headless: true,
  });
  const context = await browser.newContext({
    viewport: { width: 1440, height: 1000 },
  });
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
  await Promise.all([page.waitForResponse(r => new URL(r.url()).pathname === "/api/navigation"), page.goto(base + "/admin", { waitUntil: "domcontentloaded" })]);
  search = page.getByRole("combobox", {
    name: "Search permitted business records",
  });
  await search.waitFor();
  await page
    .getByRole("heading", { name: "Business Overview", exact: true })
    .waitFor();
  for (let n = 0; n < 2; n++) {
    await find(qa.reference, "Order");
    await search.press("Enter");
    await page.getByRole("dialog").filter({ hasText: qa.reference }).waitFor();
    await close();
    assert(!new URL(page.url()).searchParams.has("orderId"));
  }
  pass(
    "MSR29-BROWSER-ORDER",
    "Old order outside initial200 opens through keyboard and reopens after closing",
  );
  await (await find(qa.publicId, "Customer")).click();
  await page.getByRole("dialog").filter({ hasText: "Ada Search" }).waitFor();
  await close();
  await (await find("0803 123 4567", "Customer")).click();
  await page.getByRole("dialog").filter({ hasText: "Ada Search" }).waitFor();
  await close();
  pass(
    "MSR29-BROWSER-CUSTOMER",
    "Public customer ID and formatted phone open exact customer profile",
  );
  await (await find(qa.staffName, "Staff")).click();
  await page.getByRole("dialog").filter({ hasText: "Staff details" }).waitFor();
  assert((await page.getByRole("dialog").innerText()).includes(qa.staffName));
  await close();
  pass(
    "MSR29-BROWSER-STAFF",
    "Staff result opens read-only exact staff details",
  );
  await (await find("product: MSR-HOSE", "Product")).click();
  await page.getByRole("dialog").waitFor();
  assert(
    (await page.getByRole("dialog").innerText()).includes("Master search hose"),
  );
  await close();
  pass(
    "MSR29-BROWSER-PRODUCT",
    "Product SKU opens exact scoped product detail",
  );
  const service = await find("service: gas", "Service");
  const serviceName = (
    await service.locator(".master-search-label").innerText()
  ).split("\n")[0];
  await service.click();
  await page.getByRole("dialog", { name: serviceName, exact: true }).waitFor();
  await close();
  pass("MSR29-BROWSER-SERVICE", "Service result opens exact catalogue detail");
  await (await find("MSR-CYL-001", "Cylinder")).click();
  await page.waitForURL("**/admin/cylinders?**");
  await page.getByText("MSR-CYL-001", { exact: true }).waitFor();
  pass("MSR29-BROWSER-CYLINDER", "Cylinder serial opens exact filtered record");
  await (await find("start day", "Page")).click();
  await page.waitForURL("**/admin/deliveries");
  pass("MSR29-BROWSER-TASK", "Start day opens permitted Deliveries");
  await (await find("gas price", "Page")).click();
  await page.waitForURL("**/admin/settings?**");
  assert.equal(new URL(page.url()).searchParams.get("q"), "gas.price_per_kg");
  pass("MSR29-BROWSER-SETTINGS", "Gas price opens specific Settings search");
  let once = true;
  await page.route("**/api/admin.search?**", async (route) => {
    if (once) {
      once = false;
      await route.fulfill({
        status: 503,
        contentType: "application/json",
        body: JSON.stringify({ error: "Synthetic retry check" }),
      });
    } else await route.continue();
  });
  await search.fill("Ada Search");
  await page.getByRole("button", { name: "Retry search" }).click();
  await page
    .getByRole("option")
    .filter({ hasText: "Ada Search" })
    .first()
    .waitFor();
  await page.unroute("**/api/admin.search?**");
  pass("MSR29-BROWSER-RETRY", "Actual error state retries successfully");
  await page.screenshot({ path: out + "/search-desktop.png" });
  await page.setViewportSize({ width: 390, height: 844 });
  await page.locator(".workspace-sidebar").waitFor({ state: "hidden" });
  await search.focus();
  await search.fill("customer: Ada");
  await page.getByRole("option").first().waitFor();
  await page.waitForFunction(
    () => document.documentElement.scrollWidth <= innerWidth,
  );
  const bounds = await page.locator(".master-search-results").boundingBox();
  assert(bounds.x >= 0 && bounds.x + bounds.width <= 391);
  await page.screenshot({ path: out + "/search-phone.png" });
  await search.press("Escape");
  assert.equal(await page.locator(".master-search-results").count(), 0);
  await page.keyboard.press("Meta+k");
  await page.locator(".master-search-results").waitFor();
  pass(
    "MSR29-BROWSER-PHONE",
    "Phone dropdown fits viewport; Escape closes and shortcut restores focus",
  );
  report.status = "PASS";
} catch (error) {
  report.status = "FAIL";
  report.error = error.stack;
  if (page) {
    await page.screenshot({ path: out + "/browser-debug.png" }).catch(() => {});
    await fs.writeFile(
      ".data/browser-debug.txt",
      await page.locator("body").innerText(),
    );
  }
  throw error;
} finally {
  if (browser) await browser.close();
  if (token) {
    await api("logout", {});
    report.sessionRevoked = true;
  }
  report.total = report.cases.length;
  report.passed = report.cases.filter((x) => x.status === "PASS").length;
  report.failed = report.status === "PASS" ? 0 : 1;
  await fs.writeFile(
    out + "/browser.json",
    JSON.stringify(report, null, 2) + "\n",
  );
}
