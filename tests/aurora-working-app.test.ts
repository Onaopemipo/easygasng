import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import ts from "typescript";
import { adminNavigation } from "../packages/business-rules/src/admin-navigation";
import { customerNavigation } from "../packages/business-rules/src/customer-navigation";
import { auroraPageFamily, auroraPageFamilies } from "../packages/business-rules/src/aurora-design";
import { finishAuroraDialogExit } from "../apps/web/components/aurora-motion";
const sha = (bytes: string | Buffer) => createHash("sha256").update(bytes).digest("hex");
const base = "ebbad2251ae8d27944f1ca0a79fb4dd34544567a";
const presentationFiles = ["admin.tsx", "customer-workspace.tsx", "admin-overview.tsx", "ui.tsx"];
function contracts(source: string) {
  const ast = ts.createSourceFile("page.tsx", source, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
  const fields: string[] = [], handlers: string[] = [], requests: string[] = [];
  const tidy = (text: string) => text.replace(/\s+/g, " ").trim();
  function walk(node: ts.Node) {
    if ((ts.isJsxOpeningElement(node) || ts.isJsxSelfClosingElement(node)) &&
      ["input", "select", "textarea", "form"].includes(node.tagName.getText(ast))) fields.push(tidy(node.getText(ast)));
    if (ts.isJsxAttribute(node) && /^on[A-Z]/.test(node.name.getText(ast))) handlers.push(tidy(node.getText(ast)));
    if (ts.isCallExpression(node) && node.expression.getText(ast) === "api") requests.push(tidy(node.getText(ast)));
    ts.forEachChild(node, walk);
  }
  walk(ast); return { fields, handlers, requests };
}
test("AURAPP-BUSINESS-UNCHANGED: all 347 existing API, business-rule and database files retain their released hashes", async () => {
  const baseline = JSON.parse(await readFile("docs/aurora-working-app/baseline-business-files.json", "utf8"));
  assert.equal(Object.keys(baseline.files).length, 347);
  for (const [file, expected] of Object.entries(baseline.files)) assert.equal(sha(await readFile(file)), expected, file);
});
test("AURAPP-FORMS-UNCHANGED: existing form controls, event handlers and API call arguments survive the presentation migration", async () => {
  for (const name of presentationFiles) {
    const file = "apps/web/components/" + name;
    const before = execFileSync("git", ["show", base + ":" + file], { maxBuffer: 2 ** 24 }).toString();
    assert.deepEqual(contracts(await readFile(file, "utf8")), contracts(before), file);
  }
});
test("AURAPP-MENUS: all 46 approved real routes retain their navigation and design family", () => {
  const routes = [...adminNavigation.flatMap(g => g.items.map(i => i.href)), ...customerNavigation.map(i => i.href)].sort();
  assert.equal(routes.length, 46); assert.deepEqual(Object.keys(auroraPageFamilies).sort(), routes);
  assert.equal(auroraPageFamily("/admin/orders/example"), "orders");
  assert.equal(auroraPageFamily("/account-settings"), "settings");
});
test("AURAPP-NO-MOCK-RUNTIME: the app loads its own components and local fonts without the prototype client or fake datasets", async () => {
  const layout = await readFile("apps/web/app/layout.tsx", "utf8");
  assert.match(layout, /import "\.\/aurora.css"/);
  for (const file of presentationFiles) assert.doesNotMatch(await readFile("apps/web/components/" + file, "utf8"), /__EG_NATIVE__|prototypes\/|sourceElements|sample1@example/);
  const css = await readFile("apps/web/app/aurora.css", "utf8");
  assert.doesNotMatch(css, /https?:\/\//);
  for (const weight of [400, 500, 600, 700, 800]) assert.ok((await readFile(`apps/web/public/assets/fonts/jakarta-${weight}.ttf`)).length > 10000);
});
test("AURAPP-DIALOG-GUARDS: native-duration dismissal respects reduced motion and waits for exit completion", async () => {
  const original = Object.getOwnPropertyDescriptor(globalThis, "window");
  let reduced = false, options: any, finished = false, cancelled = false;
  Object.defineProperty(globalThis, "window", { configurable: true, value: { matchMedia: () => ({ matches: reduced }) } });
  const panel = { closest: () => ({ animate: (_frames: unknown, value: unknown) => {
    options = value; return { finished: Promise.resolve().then(() => { finished = true; }), cancel: () => { cancelled = true; } };
  } }) } as unknown as HTMLElement;
  try {
    const cancel = await finishAuroraDialogExit(panel); assert.equal(finished, true);
    assert.equal(options.duration, 195); assert.equal(options.easing, "cubic-bezier(0.4, 0, 0.2, 1)");
    cancel?.(); assert.equal(cancelled, true);
    options = null; reduced = true; await finishAuroraDialogExit(panel); assert.equal(options, null);
    await finishAuroraDialogExit(null);
  } finally { if (original) Object.defineProperty(globalThis, "window", original); else Reflect.deleteProperty(globalThis, "window"); }
});
