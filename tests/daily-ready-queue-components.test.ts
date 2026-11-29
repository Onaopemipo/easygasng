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
  `import React from'react';export const api=(...args)=>globalThis.dailyQueueAPI(...args);export const Notice=p=><notice {...p}/>;`,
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
        .find((b: any) => b.children.includes("Assign to today’s driver"));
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
      .find((b: any) => b.children.includes("Refresh delivery queue"));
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
