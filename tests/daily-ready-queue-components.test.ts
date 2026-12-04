import test, { after } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs/promises";
import path from "node:path";
import os from "node:os";
import { createRequire } from "node:module";
import { build } from "esbuild";
const req = createRequire(path.resolve("tests/native-renderer/package.json")),
  React = req("react"),
  { create, act } = req("react-test-renderer");
(globalThis as any).IS_REACT_ACT_ENVIRONMENT = true;
const temp = await fs.mkdtemp(path.join(os.tmpdir(), "daily-queue-"));
after(() => fs.rm(temp, { recursive: true, force: true }));
await fs.writeFile(
  path.join(temp, "ui.tsx"),
  `import React from'react';export const api=(...args)=>globalThis.dailyQueueAPI(...args);export const Loading=()=>null;export const money=n=>String(n);export const Notice=p=><notice {...p}/>;export const Modal=p=><section role="dialog" aria-label={p.title}>{p.children}</section>;`,
);
await build({
  entryPoints: ["apps/web/components/daily-ready-queue.tsx"],
  outfile: path.join(temp, "queue.cjs"),
  bundle: true,
  platform: "node",
  format: "cjs",
  jsx: "automatic",
  plugins: [
    {
      name: "host",
      setup(b) {
        b.onResolve({ filter: /^react(\/.*)?$/ }, (a) => ({
          path: req.resolve(a.path),
          external: true,
        }));
        b.onResolve({ filter: /^\.\/ui$/ }, () => ({
          path: path.join(temp, "ui.tsx"),
        }));
      },
    },
  ],
});
const Queue = req(path.join(temp, "queue.cjs")).default;
test("DF29-QUEUE-UI: follow-up outage does not block a current eligible order; reads never assign; server failure keeps retry context and stable key", async () => {
  let tree: any;
  const old = {
    document: (globalThis as any).document,
    window: (globalThis as any).window,
    api: (globalThis as any).dailyQueueAPI,
  };
  const requests: any[] = [];
  let readFail = false;
  const view = {
    run: {
      id: "run",
      driverName: "Driver",
      vehicle: "Daily van",
      availableKg: 10,
    },
    queue: [
      {
        id: "order",
        reference: "QA-ORDER",
        customerName: "QA",
        kg: 6,
        version: 2,
        ready: true,
        reasons: [],
      },
    ],
    alerts: [],
  };
  (globalThis as any).document = { visibilityState: "visible" };
  (globalThis as any).window = {
    addEventListener() {},
    removeEventListener() {},
  };
  (globalThis as any).dailyQueueAPI = async (action: string, input: any) => {
    requests.push({ action, input });
    if (action.startsWith("daily.fulfilment")) {
      if (readFail) throw Error("Read unavailable");
      return view;
    }
    if (action === "daily.followup") throw Error("Worker unavailable");
    if (action === "dispatch.assignToday")
      throw Error("Connection lost; result uncertain");
  };
  try {
    await act(async () => {
      tree = create(
        React.createElement(Queue, {
          user: { id: "owner", role: "owner" },
          branch: "lagos",
          onReview() {},
          onChange() {},
        }),
      );
    });
    const assign = () =>
      tree.root
        .findAllByType("button")
        .find((b: any) => b.props["aria-label"]?.startsWith("Assign "));
    assert(assign());
    assert.equal(assign().props.disabled, false);
    assert.equal(
      requests.filter((r) => r.action === "dispatch.assignToday").length,
      0,
    );
    assert(
      JSON.stringify(tree.toJSON()).includes(
        "follow-up notices are temporarily unavailable",
      ),
    );
    await act(async () => assign().props.onClick());
    await act(async () => assign().props.onClick());
    const writes = requests.filter((r) => r.action === "dispatch.assignToday");
    assert.equal(writes.length, 2);
    assert.equal(writes[0].input.operationKey, writes[1].input.operationKey);
    assert(JSON.stringify(tree.toJSON()).includes("result uncertain"));
    readFail = true;
    const refresh = tree.root
      .findAllByType("button")
      .find((b: any) => b.props["aria-label"] === "Refresh delivery queue");
    await act(async () => refresh.props.onClick());
    assert.equal(assign().props.disabled, true);
    assert(JSON.stringify(tree.toJSON()).includes("QA-ORDER"));
  } finally {
    if (tree) await act(async () => tree.unmount());
    (globalThis as any).document = old.document;
    (globalThis as any).window = old.window;
    (globalThis as any).dailyQueueAPI = old.api;
  }
});

test("DQR30-READ: slow initial reads survive ten seconds; cancelled browser reads retry once without assigning; persistent failures have useful recovery", async(t) => {
  let tree:any; const old={document:(globalThis as any).document,window:(globalThis as any).window,api:(globalThis as any).dailyQueueAPI};
  (globalThis as any).document={visibilityState:'visible'};(globalThis as any).window={addEventListener(){},removeEventListener(){}};
  let reads=0,writes=0,resolve:any,signal:AbortSignal;let fail=false;
  const view={run:null,queue:[],alerts:[]};
  (globalThis as any).dailyQueueAPI=async(action:string,input:any,options:any)=>{
    if(!action.startsWith('daily.fulfilment')){writes++;return{};}
    reads++;signal=options.signal;
    if(reads===1)return new Promise(r=>resolve=r);
    if(fail||reads===2)throw new DOMException('The read was cancelled.','AbortError');
    return view;
  };
  try{
    t.mock.timers.enable({apis:['setTimeout']});
    await act(async()=>{tree=create(React.createElement(Queue,{user:{id:'owner',role:'owner'},branch:'lagos',onReview(){},onChange(){}}));});
    await act(async()=>{t.mock.timers.tick(11000);});assert.equal(signal!.aborted,false);assert.equal(reads,1);assert(JSON.stringify(tree.toJSON()).includes('Checking paid orders'));
    await act(async()=>resolve(view));
    const refresh=()=>tree.root.findAllByType('button').find((b:any)=>b.props['aria-label'] === 'Refresh delivery queue');
    await act(async()=>refresh().props.onClick());assert.equal(reads,3);assert(!JSON.stringify(tree.toJSON()).includes('cancelled'));assert.equal(writes,2); // follow-up only, never assignment
    fail=true;await act(async()=>refresh().props.onClick());assert.equal(reads,5);assert(JSON.stringify(tree.toJSON()).includes('Check your connection and try again'));assert(!JSON.stringify(tree.toJSON()).includes('The read was cancelled.'));
  }finally{if(tree)await act(async()=>tree.unmount());t.mock.timers.reset();Object.assign(globalThis,{document:old.document,window:old.window,dailyQueueAPI:old.api});}
});

test("DQR30-SCOPE: branch changes and unmount cancel stale work; old responses cannot replace current private queue",async()=>{
 let tree:any;const old={document:(globalThis as any).document,window:(globalThis as any).window,api:(globalThis as any).dailyQueueAPI};const pending:any[]=[];
 (globalThis as any).document={visibilityState:'visible'};(globalThis as any).window={addEventListener(){},removeEventListener(){}};
 (globalThis as any).dailyQueueAPI=async(action:string,input:any,options:any)=>action.startsWith('daily.fulfilment')?new Promise(resolve=>pending.push({action,resolve,signal:options.signal})):{};
 const props={user:{id:'owner',role:'owner'},onReview(){},onChange(){}};const view=(name:string)=>({run:{id:name,driverName:name,vehicle:'Van',availableKg:10},queue:[{id:name,reference:name,customerName:name,kg:6,ready:true,reasons:[]}],alerts:[]});
 try{
 await act(async()=>{tree=create(React.createElement(Queue,{...props,branch:'lagos'}));});assert.equal(pending.length,1);
 await act(async()=>tree.update(React.createElement(Queue,{...props,branch:'other'})));assert.equal(pending[0].signal.aborted,true);assert.equal(pending.length,2);
 await act(async()=>pending[1].resolve(view('CURRENT')));await act(async()=>pending[0].resolve(view('PRIVATE OLD')));
 assert(JSON.stringify(tree.toJSON()).includes('CURRENT'));assert(!JSON.stringify(tree.toJSON()).includes('PRIVATE OLD'));
 await act(async()=>tree.update(React.createElement(Queue,{...props,branch:'third'})));await act(async()=>tree.unmount());tree=null;assert.equal(pending[2].signal.aborted,true);await act(async()=>pending[2].resolve(view('UNMOUNTED')));assert.equal(pending.length,3);
 }finally{if(tree)await act(async()=>tree.unmount());Object.assign(globalThis,{document:old.document,window:old.window,dailyQueueAPI:old.api});}
});

test('DSP30-QUEUE: five-row pages, customer/reference search, exception review and follow-up modal stay compact and never assign from navigation',async()=>{
 let tree:any;const old={document:(globalThis as any).document,window:(globalThis as any).window,api:(globalThis as any).dailyQueueAPI};const reviews:string[]=[],writes:string[]=[];
 (globalThis as any).document={visibilityState:'visible'};(globalThis as any).window={addEventListener(){},removeEventListener(){}};
 const queue=Array.from({length:12},(_,n)=>({id:'O'+n,reference:'EG-QA-'+n,customerName:'Customer '+n,area:'Lekki',kg:6,ready:n<11,reasons:n<11?[]:['Payment needs verification']}));
 (globalThis as any).dailyQueueAPI=async(a:string)=>{if(a.startsWith('daily.fulfilment'))return{run:{id:'R'},queue,alerts:[{kind:'low',target:'R',message:'Review actual additional gas'}]};writes.push(a);return{};};
 const button=(label:string)=>tree.root.findAllByType('button').find((b:any)=>b.props['aria-label']===label||b.children.some((c:any)=>typeof c==='string'&&c.includes(label)));
 const rows=()=>tree.root.findByType('tbody').findAllByType('tr');
 try{await act(async()=>{tree=create(React.createElement(Queue,{user:{id:'owner',role:'owner'},branch:'lagos',onReview:(id:string)=>reviews.push(id),onChange(){}}));});assert.equal(rows().length,5);assert.equal(tree.root.findAllByProps({role:'dialog'}).length,0);
 await act(async()=>button('Next delivery queue page').props.onClick());assert(JSON.stringify(tree.toJSON()).includes('EG-QA-5'));assert(!JSON.stringify(tree.toJSON()).includes('EG-QA-0'));
 await act(async()=>tree.root.findByType('input').props.onChange({target:{value:'Customer 10'}}));assert.equal(rows().length,1);assert(JSON.stringify(tree.toJSON()).includes('EG-QA-10'));assert.equal(button('Previous delivery queue page').props.disabled,true);
 await act(async()=>tree.root.findByType('input').props.onChange({target:{value:''}}));await act(async()=>button('Needs review').props.onClick());assert.equal(rows().length,1);assert(JSON.stringify(tree.toJSON()).includes('Payment needs verification'));await act(async()=>button('Review order').props.onClick());assert.deepEqual(reviews,['O11']);
 await act(async()=>button('Needs attention').props.onClick());assert.equal(tree.root.findAllByProps({role:'dialog'}).length,1);assert(JSON.stringify(tree.toJSON()).includes('Review actual additional gas'));assert(writes.every(x=>x==='daily.followup'));
 }finally{if(tree)await act(async()=>tree.unmount());Object.assign(globalThis,{document:old.document,window:old.window,dailyQueueAPI:old.api});}
});
