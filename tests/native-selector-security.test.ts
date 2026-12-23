import test, { after } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { createRequire } from "node:module";
import { spawnSync, execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
const mobile = path.resolve("apps/mobile"),
  req = createRequire(path.join(mobile, "package.json"));
const phase = "docs/design-system/native-security-audit-20261223";
const review = JSON.parse(
  fs.readFileSync(phase + "/dependency-review.json", "utf8"),
);
const lock = JSON.parse(
  fs.readFileSync(path.join(mobile, "package-lock.json"), "utf8"),
);
const dir = fs.mkdtempSync(path.join(os.tmpdir(), "easygas-ns23-tests-"));
after(() => fs.rmSync(dir, { recursive: true, force: true }));
function canonical(v: any): any {
  return v && typeof v === "object" && !Array.isArray(v)
    ? Object.fromEntries(
        Object.keys(v)
          .sort()
          .map((k) => [k, canonical(v[k])]),
      )
    : Array.isArray(v)
      ? v.map(canonical)
      : v;
}
const sha = (v: any) =>
  createHash("sha256")
    .update(JSON.stringify(canonical(v)))
    .digest("hex");
test("NS23-LOCK: exact patched selector chain preserves SDK, previous overrides and every unrelated lock entry/integrity", () => {
  const m = JSON.parse(
    fs.readFileSync(path.join(mobile, "package.json"), "utf8"),
  );
  for (const [k, v] of Object.entries(review.addedOverrides)) {
    assert.equal(m.overrides[k], v);
    delete m.overrides[k];
  }
  assert.deepEqual(m, review.manifestBefore);
  assert.deepEqual(
    Object.keys(lock.packages).sort(),
    Object.keys(review.lockEntryHashesBefore).sort(),
  );
  assert.equal(review.changedLockEntries.length, 8);
  for (const [k, v] of Object.entries(lock.packages)) {
    if (review.changedLockEntries.includes(k))
      assert.deepEqual(v, review.reviewedEntries[k], k);
    else
      assert.equal(
        sha(v),
        review.lockEntryHashesBefore[k],
        k + " unchanged dependency/integrity/platform metadata",
      );
  }
  for (const k of review.changedLockEntries) {
    const e = lock.packages[k],
      p = JSON.parse(
        fs.readFileSync(path.join(mobile, k, "package.json"), "utf8"),
      );
    assert.equal(p.version, e.version);
    assert.match(e.integrity, /^sha512-/);
    assert.match(e.resolved, /^https:\/\/registry\.npmjs\.org\//);
  }
  assert.equal(
    lock.packages["node_modules/react-native-svg"].version,
    "15.16.0",
  );
  assert.equal(lock.packages["node_modules/css-select"].version, "7.0.0");
  assert.equal(lock.packages["node_modules/domutils"].version, "4.1.2");
  assert.equal(
    fs.readFileSync(".github/workflows/release-validation.yml", "utf8"),
    execFileSync(
      "git",
      ["show", review.baseCommit + ":.github/workflows/release-validation.yml"],
      { encoding: "utf8" },
    ),
  );
});
test("NS23-SVG: actual unchanged SVG XML/CSS parser matches all eight pre-upgrade selector/cascade/variable/media fixtures", () => {
  const out = path.join(dir, "svg.json");
  const p = spawnSync(
    process.execPath,
    ["tests/helpers/native-selector-probe.mjs", "svg", out],
    { timeout: 20000, encoding: "utf8" },
  );
  assert.ifError(p.error);
  assert.equal(p.status, 0, p.stderr);
  assert.deepEqual(
    JSON.parse(fs.readFileSync(out, "utf8")),
    JSON.parse(fs.readFileSync(phase + "/svg-baseline.json", "utf8")),
  );
});
test("NS23-EXPORTS: patched ESM and CommonJS APIs preserve default DOM selector and text/serialization operations", () => {
  const script = `const assert=require('node:assert/strict'),{createRequire}=require('node:module'),{pathToFileURL}=require('node:url');const r=createRequire(process.argv[1]);const css=r('css-select'),{Element,Text,Document}=r('domhandler'),dom=r('domutils');const leaf=new Element('rect',{id:'gas',class:'fuel','data-unit':'kg12.5'},[new Text('More cooking')]),g=new Element('g',{},[leaf]),doc=new Document([g]);leaf.parent=g;g.parent=doc;for(const api of [css.default,css.selectAll])assert.deepEqual(api('g > rect.fuel[data-unit^="kg"]',doc,{xmlMode:true}),[leaf]);assert.equal(css.selectOne('#gas',doc,{xmlMode:true}),leaf);assert.equal(css.is(leaf,'rect#gas'),true);assert.equal(dom.textContent(doc),'More cooking');assert.match(dom.getOuterHTML(g),/More cooking/);import(pathToFileURL(r.resolve('css-select')).href).then(esm=>{assert.equal(typeof esm.default,'function');assert.deepEqual(esm.default('#gas',doc),[leaf]);}).catch(e=>{console.error(e);process.exitCode=1;});`;
  const p = spawnSync(
    process.execPath,
    ["-e", script, path.join(mobile, "package.json")],
    { timeout: 10000, encoding: "utf8" },
  );
  assert.ifError(p.error);
  assert.equal(p.status, 0, p.stderr);
});
test("NS23-BOUNDED: patched deep/wide DOM text, search, ancestry and serialization finish in a bounded isolated process", () => {
  const script = `const assert=require('node:assert/strict'),{createRequire}=require('node:module'),r=createRequire(process.argv[1]),dom=r('domutils'),{Element,Text}=r('domhandler');const root=new Element('g',{},[]);let n=root;for(let i=0;i<20000;i++){const c=new Element('g',{},[]);c.parent=n;n.children=[c];n=c;}const leaf=new Element('leaf',{},[new Text('fuel')]);leaf.parent=n;leaf.children[0].parent=leaf;n.children=[leaf];assert.equal(dom.textContent(root),'fuel');assert.equal(dom.findOne(x=>x.name==='leaf',[root]),leaf);assert.deepEqual(dom.findAll(x=>x.name==='leaf',[root]),[leaf]);assert.equal(dom.existsOne(x=>x.name==='leaf',[root]),true);assert(dom.compareDocumentPosition(root,leaf)&dom.DocumentPosition.CONTAINS);assert(dom.compareDocumentPosition(leaf,root)&dom.DocumentPosition.CONTAINED_BY);assert.match(dom.getOuterHTML(root,{xmlMode:true}),/fuel/);const wide=Array.from({length:20000},()=>{const x=new Element('rect',{},[]);x.parent=root;return x;});assert.deepEqual(dom.removeSubsets([root,...wide]),[root]);`;
  const p = spawnSync(
    process.execPath,
    ["-e", script, path.join(mobile, "package.json")],
    { timeout: 5000, encoding: "utf8" },
  );
  assert.ifError(p.error);
  assert.equal(p.status, 0, p.stderr);
});
test("NS23-METRO: unchanged native Metro resolver and Expo Babel transform handle patched modules for iOS/Android import/require conditions", () => {
  const out = path.join(dir, "metro.json");
  const p = spawnSync(
    process.execPath,
    ["tests/helpers/native-selector-probe.mjs", "metro", out],
    { timeout: 20000, encoding: "utf8" },
  );
  assert.ifError(p.error);
  assert.equal(p.status, 0, p.stderr);
  const result = JSON.parse(fs.readFileSync(out, "utf8"));
  assert.equal(result.status, "PASS");
  assert.equal(result.total, 32);
  assert.equal(result.mobileAppBundleProduced, false);
  assert(result.cases.every((r: any) => r.resolvedAndTransformed));
});
