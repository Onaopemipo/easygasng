import {reviewedNativeSecurityPredecessorSource} from '../scripts/lib/reviewed-native-security-20261223-source.mjs';
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync, statSync } from "node:fs";
import { createHash } from "node:crypto";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";
import { join, dirname } from "node:path";
import { spawnSync } from "node:child_process";

const mobile = fileURLToPath(new URL("../apps/mobile/", import.meta.url));
const require = createRequire(join(mobile, "package.json"));
const lock = JSON.parse(readFileSync(join(mobile, "package-lock.json"), "utf8"));
const review = JSON.parse(readFileSync(new URL("../docs/security/mobile-glob-review.json", import.meta.url), "utf8"));
const copies = Object.entries(lock.packages).filter(([path]) => path.endsWith("/picomatch"));

test("MOBILE-DEP-01: every installed glob consumer uses the integrity-pinned reviewed security patch", () => {
  assert.ok(copies.length > 0, "At least one audited matcher must be installed");
  const consumers=Object.entries(lock.packages).filter(([,entry]:any)=>entry.dependencies?.picomatch);
  assert.ok(consumers.length>=5,"Expo, Metro, Jest and file discovery consumers must remain covered");
  for(const [consumer] of consumers){
    const resolved=require.resolve("picomatch/package.json",{paths:[join(mobile,consumer)]});
    const installed=JSON.parse(readFileSync(resolved,"utf8"));
    assert.equal(installed.name,review.name,consumer+" resolved matcher");
    assert.equal(installed.version,review.version,consumer+" resolved matcher version");
    assert.ok(copies.some(([path])=>join(mobile,path)===dirname(resolved)),consumer+" resolves an integrity-checked copy");
  }
  const manifest = JSON.parse(readFileSync(join(mobile, "package.json"), "utf8"));
  assert.equal(manifest.overrides.picomatch, `npm:${review.name}@${review.version}`);
  for (const [path, entry] of copies) {
    assert.equal(entry.name, review.name, path);
    assert.equal(entry.version, review.version, path);
    assert.equal(entry.integrity, review.integrity, path);
    const folder = join(mobile, path);
    const installed = JSON.parse(readFileSync(join(folder, "package.json"), "utf8"));
    assert.equal(installed.name, review.name, path);
    assert.equal(installed.version, review.version, path);
    const files = readdirSync(folder).filter(name => name.endsWith(".js"));
    files.push(...readdirSync(join(folder, "lib")).map(name => `lib/${name}`));
    assert.deepEqual(files.sort(), Object.keys(review.files).sort(), path);
    for (const [name, hash] of Object.entries(review.files)) {
      assert.equal(createHash("sha256").update(readFileSync(join(folder, name))).digest("hex"), hash, `${path}/${name}`);
    }
  }
});

test("MOBILE-DEP-02: malicious repeated extglobs finish in bounded processes for every installed copy", () => {
  const script = `
    const assert = require('node:assert/strict');
    const pm = require(process.argv[1]);
    const a = 'a'.repeat(80);
    const cases = [
      ['+(*a)', a + '!'], ['*(*a)', a + '!'],
      ['+(a*)', a + '/'], ['*(a*)', a + '/'],
      ['+(*)', a + '/'], ['*(*)', a + '/'],
      ['+(*)b', a + '!'], ['*(*)b', a + '!'],
      ['+(*a)c', a + '!'], ['+(a*b)', 'ab'.repeat(40) + '!'],
      ['+(**)', a + '/.'], ['+(**a)', a + '!'],
      ['+(@(*a))', a + '!'], ['+(?(*a))', a + '!']
    ];
    for (const options of [{}, {windows: true}, {capture: true}]) {
      for (const [pattern, input] of cases) assert.equal(pm.isMatch(input, pattern, options), false, pattern);
    }
  `;
  for (const [path] of copies) {
    const result = spawnSync(process.execPath, ["-e", script, join(mobile, path)], { timeout: 5000, encoding: "utf8" });
    assert.ifError(result.error);
    assert.equal(result.status, 0, `${path}: ${result.stderr}`);
  }
});

test("MOBILE-DEP-03: Metro glob APIs and codegen file discovery retain expected matching", () => {
  for (const [path] of copies) {
    const pm = require(join(mobile, path));
    for (const api of ["parse", "scan", "makeRe", "compileRe", "test", "isMatch", "matchBase"]) assert.equal(typeof pm[api], "function", api);
    const matcher = pm("**/*.{js,jsx,ts,tsx}", { dot: true }, true);
    assert.ok(matcher.state);
    assert.equal(matcher("src/DriverTripTracking.tsx"), true);
    assert.equal(matcher("src/image.png"), false);
    assert.equal(pm.isMatch("src/.hidden.ts", "**/*.ts", { dot: true }), true);
    assert.equal(pm.isMatch("src/.hidden.ts", "**/*.ts"), false);
    assert.equal(pm.isMatch("App.test.tsx", "!*.test.tsx"), false);
    assert.equal(pm.isMatch("ab", "+(*(a)|*(b))"), true);
    assert.equal(pm.isMatch("foo.js", "*(*.js)"), true);
    assert.equal(pm.isMatch("abc", "+(*)c"), true);
    assert.deepEqual([...pm.makeRe("src/*.tsx", { capture: true }).exec("src/Driver.tsx")].slice(1), ["Driver"]);
    assert.equal(pm.scan("src/**/*.tsx").base, "src");
    assert.equal(require(join(mobile, path, "posix.js"))("src/*.tsx")("src/Driver.tsx"), true);
  }
  const micromatch = require("micromatch");
  assert.deepEqual(micromatch(["src/App.tsx", "src/App.test.tsx", "src/icon.png"], ["**/*.tsx", "!**/*.test.tsx"]), ["src/App.tsx"]);
  const files = require("tinyglobby").globSync(["*.tsx"], { cwd: mobile });
  for (const name of ["App.tsx", "DriverTripTracking.tsx", "TechnicianWorkspace.tsx"]) {
    assert.ok(statSync(join(mobile, name)).isFile());
    assert.ok(files.includes(name), name);
  }
});

// CI tooling security maintenance only; this does not export or build a mobile app.
test("RC20-PLIST: exact patched tooling override preserves every other lock entry, SDK version and security override; actual XML/xcode APIs remain compatible", () => {
  // Native CI intentionally starts from a shallow checkout. Fetch only the exact
  // sealed predecessor when absent; Git object verification and every assertion
  // still run. Never accept a missing historical object or an unpinned ref.
  const repository=fileURLToPath(new URL('../',import.meta.url));
  const security=JSON.parse(readFileSync(new URL('../docs/design-system/native-security-audit-20261223/source-changes.json',import.meta.url),'utf8'));
  assert.equal(security.baseCommit,'0fcbd2cb7f5c38877b548cfcee37cdba1f71e44c');
  if(spawnSync('git',['cat-file','-e',security.baseCommit+'^{commit}'],{cwd:repository}).status!==0){
    const fetched=spawnSync('git',['fetch','--no-tags','--depth=1','origin',security.baseCommit],{cwd:repository,encoding:'utf8',timeout:60000});
    assert.ifError(fetched.error);assert.equal(fetched.status,0,'Exact reviewed native predecessor must be available');
  }
  const review=JSON.parse(readFileSync(new URL('../docs/design-system/retained-pages-contrast-20261220/plist-security-continuation.json',import.meta.url),'utf8'));
  const manifest=JSON.parse(reviewedNativeSecurityPredecessorSource('apps/mobile/package.json',readFileSync(join(mobile,'package.json'),'utf8')));
  const lock=JSON.parse(reviewedNativeSecurityPredecessorSource('apps/mobile/package-lock.json',readFileSync(join(mobile,'package-lock.json'),'utf8')));
  assert.equal(manifest.overrides.plist,review.patchedVersion);delete manifest.overrides.plist;assert.deepEqual(manifest,review.manifestBefore);
  function canonical(value:any):any {return value&&typeof value==='object'&&!Array.isArray(value)?Object.fromEntries(Object.keys(value).sort().map(k=>[k,canonical(value[k])])):Array.isArray(value)?value.map(canonical):value;}
  const sha=(value:any)=>createHash('sha256').update(JSON.stringify(canonical(value))).digest('hex');
  assert.deepEqual(Object.keys(lock.packages).sort(),Object.keys(review.lockEntryHashesBefore).sort());
  for(const [path,entry]of Object.entries(lock.packages))if(path==='node_modules/plist')assert.deepEqual(entry,review.reviewedPlistEntry);else assert.equal(sha(entry),review.lockEntryHashesBefore[path],path+' unchanged dependency/integrity/platform metadata');
  assert.equal(lock.packages['node_modules/plist'].version,'5.0.1');assert.match(lock.packages['node_modules/plist'].integrity,/^sha512-/);
  // Expo/xcode tooling runs in plain Node. The web suite's tsx loader changes
  // require(ESM) namespace interop; isolate the actual consumer invocation while
  // retaining every XML/API assertion and checking the ESM named API as well.
  const script=`
    const assert=require('node:assert/strict'),{createRequire}=require('node:module'),{pathToFileURL}=require('node:url');
    const requireMobile=createRequire(process.argv[1]);
    const simple=requireMobile('simple-plist'),original={CFBundleName:'EasyGas',enabled:true,count:3,nested:{label:'Cooking & delivery'},items:['one','two']};
    assert.deepEqual(simple.parse(simple.stringify(original)),original);assert.equal(typeof requireMobile('xcode').project,'function');
    const plist=requireMobile('plist');assert.equal(typeof plist.parse,'function');assert.equal(typeof plist.build,'function');assert.deepEqual(plist.parse(plist.build(original)),original);
    import(pathToFileURL(requireMobile.resolve('plist')).href).then(esm=>{assert.equal(typeof esm.parse,'function');assert.equal(typeof esm.build,'function');assert.deepEqual(esm.parse(esm.build(original)),original);}).catch(error=>{console.error(error);process.exitCode=1;});
  `;
  const result=spawnSync(process.execPath,['-e',script,join(mobile,'package.json')],{timeout:10000,encoding:'utf8'});
  assert.ifError(result.error);assert.equal(result.status,0,result.stderr);
});
