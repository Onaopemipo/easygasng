import {reviewedCurrentSourceHash} from "../scripts/lib/reviewed-current-source.mjs";
import {reviewedSameVisitSourceHash} from "../scripts/lib/reviewed-same-visit-source.mjs";
import test, { after } from "node:test";
import assert from "node:assert/strict";
import { withReadDeadline } from "../apps/web/components/read-deadline";
import fs from "node:fs/promises";
import path from "node:path";
import os from "node:os";
import { createRequire } from "node:module";
import { build } from "esbuild";


const req = createRequire(path.resolve("tests/native-renderer/package.json"));
const React = req("react"),
  { create, act } = req("react-test-renderer");
(globalThis as any).IS_REACT_ACT_ENVIRONMENT = true;
const temp = await fs.mkdtemp(
  path.join(os.tmpdir(), "easygas-loading-client-"),
);
after(() => fs.rm(temp, { recursive: true, force: true }));
const browser = path.join(temp, "browser.tsx");
await fs.writeFile(
  browser,
  `import React from 'react';export const createPortal=(c)=>c;export const usePathname=()=>'/admin/orders';export const useSearchParams=()=>new URLSearchParams();export const useRouter=()=>({push(){},replace(){}});export default function Link({children,...p}){return <a {...p}>{children}</a>}`,
);
await build({
  stdin: {
    contents: `export {api} from './apps/web/components/ui';export {useRecordsData} from './apps/web/components/use-records-data';export {RetainedReadScope,useRetainedReadState,retainedActorIdentity} from './apps/web/components/retained-read-state';export * from './apps/web/components/retained-read-store';export {default as ProfessionalServices} from './apps/web/components/professional-services';`,
    resolveDir: process.cwd(),
    loader: "tsx",
  },
  outfile: path.join(temp, "ui.cjs"),
  bundle: true,
  format: "cjs",
  platform: "node",
  jsx: "automatic",
  plugins: [
    {
      name: "browser",
      setup(b) {
        b.onResolve({ filter: /^react(\/.*)?$/ }, (a) => ({
          path: req.resolve(a.path),
          external: true,
        }));
        b.onResolve(
          { filter: /^(react-dom|next\/navigation|next\/link)$/ },
          () => ({ path: browser }),
        );
      },
    },
  ],
});
const { api, useRecordsData } = createRequire(import.meta.url)(
  path.join(temp, "ui.cjs"),
);
test("LOAD-DEADLINE: stalled headers/body and ignored abort settle once, with no automatic retry; fast success and caller cancellation clear their timers", async () => {
  for (const stage of ["headers", "body"]) {
    let calls = 0,
      readSignal: AbortSignal | undefined;
    const start = performance.now();
    await assert.rejects(
      () =>
        withReadDeadline(
          async (signal) => {
            calls++;
            readSignal = signal;
            if (stage === "body") await Promise.resolve({ status: 200 });
            return await new Promise(() => {});
          },
          undefined,
          25,
        ),
      (e: any) => e.code === "READ_TIMEOUT" && e.status === 408,
    );
    assert.equal(calls, 1);
    assert.equal(readSignal?.aborted, true);
    assert.ok(performance.now() - start < 500);
  }
  let fastSignal: AbortSignal | undefined;
  assert.equal(
    await withReadDeadline(
      async (s) => {
        fastSignal = s;
        return 7;
      },
      undefined,
      20,
    ),
    7,
  );
  await new Promise((r) => setTimeout(r, 30));
  assert.equal(fastSignal?.aborted, false);
  const c = new AbortController();
  let calls = 0;
  const pending = withReadDeadline(
    async () => {
      calls++;
      return await new Promise(() => {});
    },
    c.signal,
    30,
  );
  c.abort();
  await assert.rejects(
    () => pending,
    (e: any) => e.name === "AbortError",
  );
  assert.equal(calls, 0);
});
const response = (status: number, data: any) => ({
  ok: status < 400,
  status,
  json: async () => data,
});
function environment() {
  const prior = { window: (globalThis as any).window, fetch: globalThis.fetch };
  const events: string[] = [];
  (globalThis as any).window = {
    location: {
      href: "https://demo.test/admin/orders",
      pathname: "/admin/orders",
      assign: (s: string) => events.push(s),
    },
    dispatchEvent: (e: any) => events.push(e.type),
  };
  return { events, restore: () => Object.assign(globalThis, prior) };
}
function Harness({
  action,
  scope,
  refresh = 0,
}: {
  action: string;
  scope: string;
  refresh?: number;
}) {
  const r = useRecordsData(action, refresh, scope);
  return React.createElement(
    "section",
    null,
    React.createElement("pre", null, JSON.stringify(r)),
    React.createElement("button", { onClick: r.retry }, "Try again"),
  );
}
const text = (t: any): string =>
  t == null
    ? ""
    : typeof t === "string"
      ? t
      : Array.isArray(t)
        ? t.map(text).join(" ")
        : text(t.children);
test("LOAD-RECOVERY: actual shared API preserves errors/permissions, and scoped hook aborts navigation, rejects late data and retries only on request", async () => {
  const env = environment();
  let tree: any;
  try {
    const pending: any[] = [];
    globalThis.fetch = async (_u: any, options: any) =>
      new Promise((resolve) =>
        pending.push({ resolve, signal: options.signal }),
      );
    await act(async () => {
      tree = create(
        React.createElement(Harness, { action: "orders", scope: "owner-A" }),
      );
    });
    assert.equal(pending.length, 1);
    await act(async () =>
      tree.update(
        React.createElement(Harness, { action: "orders", scope: "finance-B" }),
      ),
    );
    assert.equal(pending[0].signal.aborted, true);
    assert.equal(pending.length, 2);
    await act(async () =>
      pending[0].resolve(response(200, [{ id: "secret-old-owner-row" }])),
    );
    assert.doesNotMatch(text(tree.toJSON()), /secret-old-owner/);
    await act(async () =>
      pending[1].resolve(
        response(403, { error: "No branch permission", code: "FORBIDDEN" }),
      ),
    );
    assert.match(text(tree.toJSON()), /No branch permission/);
    assert.equal(pending.length, 2);
    await act(async () => tree.root.findByType("button").props.onClick());
    assert.equal(pending.length, 3);
    await act(async () =>
      pending[2].resolve(response(200, [{ id: "finance-B-row" }])),
    );
    assert.match(text(tree.toJSON()), /finance-B-row/);
    await act(async () => tree.unmount());
    tree = null;
    let signal: AbortSignal | undefined,
      calls = 0;
    globalThis.fetch = async (_u: any, o: any) => {
      calls++;
      signal = o.signal;
      return response(200, { ok: true }) as any;
    };
    assert.deepEqual(
      await api("order.transition", {
        id: "synthetic",
        operationKey: "one-key",
      }),
      { ok: true },
    );
    assert.equal(calls, 1);
    assert.equal(signal, undefined);
    assert.ok(env.events.includes("easygas:committed"));
    globalThis.fetch = async () =>
      response(401, {
        error: "Session expired",
        code: "UNAUTHENTICATED",
      }) as any;
    await assert.rejects(
      () => api("orders"),
      (e: any) => e.status === 401,
    );
    assert.ok(env.events.includes("easygas:unauthenticated"));
    assert.ok(env.events.includes("/login"));
  } finally {
    if (tree) await act(async () => tree.unmount());
    env.restore();
  }
});

test("LOAD-SOURCE: five exact reviewed web files preserve published baselines and mutations/native source remain outside the loading allowlist", async () => {
  const { reviewedLoadingSourceHash } = await import(
    "../scripts/lib/reviewed-loading-source.mjs"
  );
  const { createHash } = await import("node:crypto");
  const review = JSON.parse(
    await fs.readFile(
      "docs/loading-performance/reviewed-source-changes.json",
      "utf8",
    ),
  );
  for (const [file, baseline] of Object.entries(review.baseline)) {
    assert.equal(
      await reviewedCurrentSourceHash(file, await reviewedLoadingSourceHash(file, baseline)),
      createHash("sha256")
        .update(await fs.readFile(file))
        .digest("hex"),
    );
    await assert.rejects(
      () => reviewedLoadingSourceHash(file, "tampered"),
      /loading repair historical baseline/,
    );
  }
  for (const [file, hash] of Object.entries(review.newFiles))
    assert.equal(
      createHash("sha256")
        .update(await fs.readFile(file))
        .digest("hex"),
      await reviewedCurrentSourceHash(file, await reviewedSameVisitSourceHash(file,hash)),
    );
  assert.equal(
    await reviewedLoadingSourceHash("apps/mobile/App.tsx", "unchanged-native"),
    "unchanged-native",
  );
  assert.equal(
    await reviewedLoadingSourceHash(
      "apps/web/lib/delivery.ts",
      "unchanged-mutation",
    ),
    "unchanged-mutation",
  );
});

// RC20: exercise actual React hooks and the real API transport with delayed responses.
const retained = createRequire(import.meta.url)(path.join(temp, "ui.cjs"));
function retainedEnvironment() {
 const env=environment(), listeners=new Map<string,Set<(e:any)=>void>>();
 const w=(globalThis as any).window;
 w.addEventListener=(name:string,fn:any)=>{if(!listeners.has(name))listeners.set(name,new Set());listeners.get(name)!.add(fn);};
 w.removeEventListener=(name:string,fn:any)=>listeners.get(name)?.delete(fn);
 w.location.reload=()=>env.events.push('reload');
 return {...env,emit:(name:string,event:any)=>listeners.get(name)?.forEach(fn=>fn(event))};
}
function scopedView(identity:string,route:string,props:any={}) {
 return React.createElement(retained.RetainedReadScope,{identity,route},React.createElement(Harness,{action:'orders',scope:'rows',...props}));
}
test('RC20-STORE: bounded memory snapshots clone values, expire, evict least recently used entries and reject old auth/mutation tickets',()=>{
 let now=0;const cache=retained.createRetainedReadStore({now:()=>now,maxEntries:2,maxBytes:150,maxAge:100});
 const ticket={generation:0,revision:0}, source={id:'one'};
 assert.equal(cache.write('a',source,ticket),true);source.id='changed';assert.equal(cache.read('a').id,'one');
 cache.read('a').id='mutated';assert.equal(cache.read('a').id,'one');
 cache.write('b',{id:'two'},ticket);cache.read('a');cache.write('c',{id:'three'},ticket);assert.equal(cache.read('b'),undefined);
 assert.equal(cache.write('huge','x'.repeat(500),ticket),false);
 cache.invalidate();assert.equal(cache.write('old',{id:'late'},ticket),false);assert.equal(cache.read('a').id,'one');
 now=101;assert.equal(cache.read('a'),undefined);cache.clear();assert.equal(cache.size(),0);assert.equal(cache.write('late',{},ticket),false);
});
test('RC20-RETURN: remount renders prior authorised rows while a fresh no-store read waits; actor, role, branch and query boundaries never reuse another view',async()=>{
 const env=retainedEnvironment();let tree:any;const pending:any[]=[];retained.retainedReadStore.clear();
 try {
  globalThis.fetch=async (_u:any,o:any)=>new Promise(resolve=>pending.push({resolve,options:o}));
  await act(async()=>{tree=create(scopedView('customer:A:lagos','/orders'));});
  await act(async()=>pending[0].resolve(response(200,[{id:'authorised-A'}])));
  assert.match(text(tree.toJSON()),/authorised-A/);await act(async()=>tree.unmount());
  await act(async()=>{tree=create(scopedView('customer:A:lagos','/orders'));});
  assert.match(text(tree.toJSON()),/authorised-A/);assert.equal(pending.length,2);assert.equal(pending[1].options.cache,'no-store');
  await act(async()=>pending[1].resolve(response(503,{error:'Temporary refresh outage'})));
  assert.match(text(tree.toJSON()),/authorised-A/);assert.match(text(tree.toJSON()),/Temporary refresh outage/);
  for(const [identity,route] of [['customer:B:lagos','/orders'],['owner:A:lagos','/orders'],['customer:A:lekki','/orders'],['customer:A:lagos','/orders?status=cancelled']]){
   await act(async()=>tree.update(scopedView(identity,route)));assert.doesNotMatch(text(tree.toJSON()),/authorised-A/);
  }
  await act(async()=>tree.update(scopedView('customer:A:lagos','/orders')));assert.match(text(tree.toJSON()),/authorised-A/);
 }finally{if(tree)await act(async()=>tree.unmount());retained.retainedReadStore.clear();env.restore();}
});
test('RC20-AUTH: permission failure clears every private read and an old session response cannot repopulate or erase a new session',async()=>{
 const env=retainedEnvironment();let tree:any;retained.retainedReadStore.clear();const pending:any[]=[];
 try {
  globalThis.fetch=async()=>new Promise(resolve=>pending.push({resolve}));
  await act(async()=>{tree=create(scopedView('owner:A','/orders'));});await act(async()=>pending[0].resolve(response(200,[{id:'private-owner-row'}])));
  const oldTicket=retained.retainedReadTicket();
  await act(async()=>{retained.observeRetainedApi('logout','{}',{ok:true},200,oldTicket);});
  assert.doesNotMatch(text(tree.toJSON()),/private-owner-row/);assert.equal(retained.retainedReadStore.size(),0);
  const freshTicket=retained.retainedReadTicket();retained.retainedReadStore.write('new-session',{id:'new'},freshTicket);
  retained.observeRetainedApi('orders',undefined,{},401,oldTicket);assert.equal(retained.retainedReadStore.read('new-session').id,'new');
  retained.observeRetainedApi('orders',undefined,{id:'late'},200,oldTicket);assert.equal(retained.retainedReadStore.size(),1);
  await act(async()=>retained.observeRetainedApi('orders',undefined,{code:'FORBIDDEN'},403,freshTicket));assert.equal(retained.retainedReadStore.size(),0);
 }finally{if(tree)await act(async()=>tree.unmount());retained.retainedReadStore.clear();env.restore();}
});
test('RC20-FRESH-WRITES: no HTTP response is served from presentation memory; each write and read reaches the original API and stale reads cannot become fresh snapshots',async()=>{
 const env=retainedEnvironment();retained.retainedReadStore.clear();const requests:any[]=[];
 try {
  globalThis.fetch=async (url:any,options:any)=>{requests.push({url,options});return response(200,{id:'server',ok:true}) as any;};
  const before=await api('orders');assert.equal(retained.retainedResultCurrent(before),true);
  await api('order.transition',{id:'test-only',operationKey:'retained-view-test'});
  assert.equal(retained.retainedResultCurrent(before),false);
  const next=await api('orders');assert.equal(retained.retainedResultCurrent(next),true);
  assert.equal(requests.length,3);assert.equal(requests[0].options.method??'GET','GET');assert.equal(requests[0].options.cache,'no-store');assert.equal(requests[1].options.method,'POST');
  assert.equal(JSON.parse(requests[1].options.body).operationKey,'retained-view-test');assert.equal(requests[2].options.cache,'no-store');
 }finally{retained.retainedReadStore.clear();env.restore();}
});
test('RC20-CROSS-TAB: cross-tab sign-out and restored document re-enter the original server gate, while unrelated storage does not reload',async()=>{
 const env=retainedEnvironment();let tree:any;
 try{
  globalThis.fetch=async()=>response(200,[]) as any;
  await act(async()=>{tree=create(scopedView('owner:A','/orders'));});
  env.emit('storage',{key:'easygas.cart'});assert.equal(env.events.includes('reload'),false);
  await act(async()=>env.emit('storage',{key:'easygas.auth.changed'}));assert.equal(env.events.filter(x=>x==='reload').length,1);
  env.emit('pageshow',{persisted:false});assert.equal(env.events.filter(x=>x==='reload').length,1);
  await act(async()=>env.emit('pageshow',{persisted:true}));assert.equal(env.events.filter(x=>x==='reload').length,2);
 }finally{if(tree)await act(async()=>tree.unmount());retained.retainedReadStore.clear();env.restore();}
});
test('RC20-PUBLIC-NAV: public same-origin retention preserves analytics private/query/hash/external boundaries and sends no extra page-view events',async()=>{
 const {retainedPublicPageNavigation:allowed,prepareRetainedPublicNavigation:prepare}=await import('../apps/web/lib/retained-public-navigation');
 assert.equal(allowed('https://demo.test/products','/help'),true);
 for(const dest of ['/account','/admin/orders','/checkout','/login','/products?q=private','/help#private','https://other.test/help','https://name:password@demo.test/help'])assert.equal(allowed('https://demo.test/products',dest),false,dest);
 const calls:any[]=[];const target={location:{href:'https://demo.test/products'},easygasAnalyticsLoaded:true,gtag:(...args:any[])=>calls.push(args)} as any;
 assert.equal(prepare(target,'/help'),true);assert.equal(calls.length,1);assert.deepEqual(calls[0],['set',{page_location:'https://demo.test/help',page_referrer:'',page_title:'EasyGas public website'}]);
 assert.equal(prepare(target,'/account'),false);assert.equal(calls.length,1);
});

test('RC20-PUBLISHED: a normal guest session denial cannot clear published compatibility content, and return visits render it before refresh completes',async()=>{
 const env=retainedEnvironment();let tree:any;const pending:any[]=[];
 function Published(){const [value,setValue]=retained.useRetainedReadState('published-compatibility-test',null,undefined,'public-read');React.useEffect(()=>{let live=true;api('compatibility?productId=published-test').then((data:any)=>{if(live)setValue(data);});return()=>{live=false;};},[]);return React.createElement('pre',null,JSON.stringify(value));}
 try{
  globalThis.fetch=async()=>new Promise(resolve=>pending.push({resolve}));
  await act(async()=>{tree=create(React.createElement(Published));});
  await act(async()=>pending[0].resolve(response(200,[{id:'published-reviewed-record'}])));assert.match(text(tree.toJSON()),/published-reviewed-record/);
  await act(async()=>retained.observeRetainedApi('me',undefined,{code:'UNAUTHENTICATED'},401,retained.retainedReadTicket()));assert.match(text(tree.toJSON()),/published-reviewed-record/);
  await act(async()=>tree.unmount());await act(async()=>{tree=create(React.createElement(Published));});assert.match(text(tree.toJSON()),/published-reviewed-record/);assert.equal(pending.length,2);await act(async()=>pending[1].resolve(response(200,[{id:'published-refreshed-record'}])));
 }finally{if(tree)await act(async()=>tree.unmount());env.restore();}
});
test('RC20-DENIAL-UI: actual scoped rows remove private data and show a permission error after a fresh read is denied',async()=>{
 const env=retainedEnvironment();let tree:any;const pending:any[]=[];retained.retainedReadStore.clear();
 try{
  globalThis.fetch=async()=>new Promise(resolve=>pending.push({resolve}));
  await act(async()=>{tree=create(scopedView('finance:A','/admin/finance'));});await act(async()=>pending[0].resolve(response(200,[{id:'private-finance-row'}])));
  await act(async()=>tree.root.findByType('button').props.onClick());await act(async()=>pending[1].resolve(response(403,{code:'FORBIDDEN',error:'Permission removed'})));
  assert.doesNotMatch(text(tree.toJSON()),/private-finance-row/);assert.match(text(tree.toJSON()),/Permission removed/);
 }finally{if(tree)await act(async()=>tree.unmount());retained.retainedReadStore.clear();env.restore();}
});

 test('RC20-STAFF-BOUNDARY: missing actor/access during sign-out renders safely and never carries staff rows into the guest scope',async()=>{
 const env=retainedEnvironment();let tree:any;const pending:any[]=[];retained.retainedReadStore.clear();
 try{
  globalThis.fetch=async()=>new Promise(resolve=>pending.push({resolve}));
  const actor={id:'staff-boundary',role:'owner',branchId:'lagos'};
  await act(async()=>{tree=create(scopedView(retained.retainedActorIdentity(actor,['orders']),'/admin/orders'));});
  await act(async()=>pending[0].resolve(response(200,[{id:'staff-private-row'}])));assert.match(text(tree.toJSON()),/staff-private-row/);
  await act(async()=>tree.update(scopedView(retained.retainedActorIdentity(null,undefined),'/admin/orders')));assert.doesNotMatch(text(tree.toJSON()),/staff-private-row/);
  await act(async()=>pending[1].resolve(response(403,{code:'FORBIDDEN',error:'Sign in required'})));assert.match(text(tree.toJSON()),/Sign in required/);
 }finally{if(tree)await act(async()=>tree.unmount());retained.retainedReadStore.clear();env.restore();}
});

test('RC20-PUBLIC-SERVICES: the actual published service catalogue remains visible after the normal anonymous session check',async()=>{
 const env=retainedEnvironment();let tree:any;const oldDocument=(globalThis as any).document;
 (globalThis as any).document={hidden:false,addEventListener(){},removeEventListener(){},querySelector(){return null;},getElementById(){return null;}};
 try{
  globalThis.fetch=async(url:any)=>response(200,String(url).includes('services.catalogue')?[{id:'published-service',name:'Published cooker servicing',active:true,config:{description:'Reviewed service',priceKobo:1500000,pricingModel:'starting',durationMinutes:60}}]:[]) as any;
  await act(async()=>{tree=create(React.createElement(retained.ProfessionalServices,{user:null,publicPage:true}));});
  assert.match(text(tree.toJSON()),/Published cooker servicing/);
  await act(async()=>retained.observeRetainedApi('me',undefined,{code:'UNAUTHENTICATED'},401,retained.retainedReadTicket()));
  assert.match(text(tree.toJSON()),/Published cooker servicing/);assert.doesNotMatch(text(tree.toJSON()),/No services available|Loading services/);
 }finally{if(tree)await act(async()=>tree.unmount());(globalThis as any).document=oldDocument;env.restore();}
});
