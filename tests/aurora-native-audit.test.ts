import test from "node:test";
import assert from "node:assert/strict";
import {createRequire} from "node:module";
import {readFileSync} from "node:fs";
import {resolve} from "node:path";
import {spawnSync} from "node:child_process";
const mobile=resolve("apps/mobile");
const require=createRequire(mobile+"/package.json");
test("AURAPP-DEPS-CSS: patched parser preserves real SVG selectors and rejects raw CSS delimiter injection",()=>{
  const css=require("css-select"),what=require("css-what"),{Element}=require("domhandler");
  const path=new Element("path",{class:"gas","data-kind":"lpg"}),other=new Element("circle",{class:"other"});
  const group=new Element("g",{id:"parent"},[path,other]),svg=new Element("svg",{class:"scope"},[group]);
  group.parent=svg;path.parent=group;other.parent=group;
  for(const selector of ['svg > g path.gas','g > path[data-kind="lpg"]','g > path:first-child','path:not(.other)'])assert.equal(css.selectAll(selector,[svg])[0],path,selector);
  assert.match(what.stringify(what.parse('.scope\\{\\} body')),/\\\{/);
  assert.throws(()=>what.parse('.scope }body{color:red}x'));
  const nested=':is('.repeat(10000)+'x'+')'.repeat(10000),start=Date.now();
  assert.equal(what.stringify(what.parse(nested)),nested);assert(Date.now()-start<5000);
});
test("AURAPP-DEPS-SEMVER: every native range parser uses its patched major line and handles crafted long ranges in bounded processes",()=>{
  const lock=JSON.parse(readFileSync(mobile+"/package-lock.json","utf8"));
  const entries=Object.entries(lock.packages).filter(([name])=>name.endsWith('/semver')) as [string,{version:string}][];
  assert(entries.length>0);
  for(const [name,entry]of entries){
    assert(['6.3.2','7.8.6'].includes(entry.version),name);
    const run=spawnSync(process.execPath,['-e',`const assert=require('node:assert/strict'),s=require(process.argv[1]);assert(s.satisfies('1.2.3','^1.0.0'));assert.equal(s.validRange('v'.repeat(100000)+'1.2.3'),null);`,resolve(mobile,name)],{timeout:5000,encoding:'utf8'});
    assert.ifError(run.error);assert.equal(run.status,0,run.stderr);
  }
});
