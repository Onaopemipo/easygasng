import test, { after } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs/promises";
import path from "node:path";
import os from "node:os";
import { createRequire } from "node:module";
import { build } from "esbuild";
const req = createRequire(path.resolve("tests/native-renderer/package.json"));
const React = req("react"),
  { create, act } = req("react-test-renderer");
(globalThis as any).IS_REACT_ACT_ENVIRONMENT = true;
const temp = await fs.mkdtemp(path.join(os.tmpdir(), "easygas-refill-ui-"));
after(() => fs.rm(temp, { recursive: true, force: true }));
const shim = path.join(temp, "transport.tsx");
await fs.writeFile(
  shim,
  `import React from 'react';export const api=(...args)=>globalThis.refillUIApi(...args);export const Notice=({message})=>React.createElement('p',null,message);`,
);
await build({
  entryPoints: ["apps/web/components/driver-delivery-controls.tsx"],
  outfile: path.join(temp, "test.cjs"),
  bundle: true,
  format: "cjs",
  platform: "node",
  jsx: "automatic",
  loader: { ".css": "empty" },
  plugins: [
    {
      name: "transport",
      setup(b) {
        b.onResolve({ filter: /^react(\/.*)?$/ }, (a) => ({
          path: req.resolve(a.path),
          external: true,
        }));
        b.onResolve({ filter: /^\.\/ui$/ }, () => ({ path: shim }));
      },
    },
  ],
});
const Component = createRequire(import.meta.url)(
  path.join(temp, "test.cjs"),
).default;
test("DRF-UI: actual driver form completes refill without a code, requires current photo/meter readiness and records only confirmed actual COD; product deliveries retain codes", async () => {
  let response: any = { photos: [{ id: "current-proof" }] };
  (globalThis as any).refillUIApi = async () => response;
  let tree: any;
  const writes: any[] = [];
  const original = globalThis.FormData;
  const order = {
    id: "refill",
    tracking_version: 4,
    status: "out_for_delivery",
    payment_method: "cash_on_delivery",
    payment_status: "unpaid",
    total_kobo: 1580000,
    gas_lines: [{ grams: 6000 }],
    items: [],
    attempt: { id: "visit", state: "arrived" },
  };
  const props = {
    order,
    disabled: false,
    lpg: { pickupReady: true, handoverReady: true },
    write: async (...args: any[]) => {
      writes.push(args);
    },
    refresh: async () => {},
  };
  try {
    await act(async () => {
      tree = create(React.createElement(Component, props));
    });
    assert.equal(tree.root.findAllByProps({ name: "code" }).length, 0);
    assert.equal(tree.root.findAllByProps({ name: "cashCollected" }).length, 1);
    const form = () =>
      tree.root
        .findAllByType("form")
        .find((f: any) => f.findAllByProps({ name: "handover" }).length);
    assert.equal(form().findByType("fieldset").props.disabled, false);
    (globalThis as any).FormData = class {
      get(k: string) {
        return ["cashCollected", "handover"].includes(k) ? "on" : null;
      }
    };
    await act(async () =>
      form().props.onSubmit({ preventDefault() {}, currentTarget: {} }),
    );
    assert.deepEqual(writes[0], [
      "driver.complete",
      { orderId: "refill", version: 4, collectedKobo: 1580000, handover: true },
    ]);
    await act(async () => {
      tree.update(
        React.createElement(Component, {
          ...props,
          lpg: { pickupReady: true, handoverReady: false },
        }),
      );
    });
    assert.equal(form().findByType("fieldset").props.disabled, true);
    response = { photos: [] };
    await act(async () => {
      tree.update(
        React.createElement(Component, {
          ...props,
          order: {
            ...order,
            id: "new-refill",
            attempt: { id: "new-visit", state: "arrived" },
          },
        }),
      );
    });
    assert.equal(form().findByType("fieldset").props.disabled, true);
    response = { photos: [{ id: "product-proof" }] };
    await act(async () => {
      tree.update(
        React.createElement(Component, {
          ...props,
          order: {
            ...order,
            id: "product",
            gas_lines: [],
            items: [{ quantity: 1 }],
            payment_status: "verified",
            attempt: { id: "product-visit", state: "arrived" },
          },
        }),
      );
    });
    assert.equal(tree.root.findAllByProps({ name: "code" }).length, 1);
    assert.equal(tree.root.findAllByProps({ name: "cashCollected" }).length, 0);
  } finally {
    globalThis.FormData = original;
    await act(async () => tree?.unmount());
    delete (globalThis as any).refillUIApi;
  }
});
