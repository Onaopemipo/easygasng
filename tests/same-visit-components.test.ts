import test, { after } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { createRequire } from "node:module";
import { build } from "esbuild";
const req = createRequire(path.resolve("tests/native-renderer/package.json"));
const React = req("react");
const { create, act } = req("react-test-renderer");
(globalThis as any).IS_REACT_ACT_ENVIRONMENT = true;
const dir = await fs.mkdtemp(path.join(os.tmpdir(), "easygas-visit-ui-"));
after(() => fs.rm(dir, { recursive: true, force: true }));
await fs.writeFile(
  path.join(dir, "ui.tsx"),
  `import React from 'react';export const api=(...args)=>globalThis.visitUIApi(...args);export const Notice=({message})=><p role="status">{message}</p>;export const money=n=>'NGN'+n/100;`,
);
await build({
  stdin: {
    contents: `export {default as Extra} from './apps/web/components/same-visit-order';export {DriverAssignmentChoices as Choices} from './apps/web/components/driver-assignment';`,
    resolveDir: process.cwd(),
    loader: "tsx",
  },
  outfile: path.join(dir, "test.cjs"),
  bundle: true,
  format: "cjs",
  platform: "node",
  jsx: "automatic",
  plugins: [
    {
      name: "stubs",
      setup(b) {
        b.onResolve({ filter: /^react(\/.*)?$/ }, (a) => ({
          path: req.resolve(a.path),
          external: true,
        }));
        b.onResolve({ filter: /^\.\/ui$/ }, () => ({
          path: path.join(dir, "ui.tsx"),
        }));
      },
    },
  ],
});
const { Extra, Choices } = req(path.join(dir, "test.cjs"));
const text = (t: any) => JSON.stringify(t.toJSON());
test("VISIT-UI: review before creation locks visit scope, keeps one request identity on failure, and opens the created separate order", async () => {
  let tree: any,
    opened = "",
    failure = true;
  const calls: any[] = [];
  (globalThis as any).visitUIApi = async (action: string, data: any) => {
    calls.push({ action, data });
    if (action === "order.visit.context")
      return {
        customerName: "Synthetic customer",
        parentReference: "EG-ORIGINAL",
        address: { street: "12 Synthetic Street", zone: "Synthetic area" },
        driver: { name: "Synthetic driver" },
        products: [{ id: "hose", name: "Hose" }],
        capacitiesKg: [6, 12.5],
      };
    if (action === "order.visit.quote")
      return { quoteHash: "f".repeat(64), totalKobo: 350000, deliveryKobo: 0 };
    if (failure) {
      failure = false;
      throw Error("Synthetic timeout; outcome unknown");
    }
    return {
      orderId: "child",
      reference: "EG-EXTRA",
      status: "placed",
      paymentLink: {
        id: "synthetic-link",
        url: "http://localhost/phone-order#synthetic",
        expiresAt: new Date(Date.now() + 86400000).toISOString(),
      },
    };
  };
  try {
    await act(async () => {
      tree = create(
        React.createElement(Extra, {
          order: { id: "parent", tracking_version: 4 },
          onCreated: async (id: string) => {
            opened = id;
          },
        }),
      );
    });
    assert.match(text(tree), /Additional delivery/);
    assert.equal(tree.root.findAllByType("select").length, 2);
    await act(async () => {
      tree.root
        .findAllByType("select")[0]
        .props.onChange({ target: { value: "hose" } });
      tree.root.findByType("textarea").props.onChange({
        target: { value: "Synthetic caller extra goods request" },
      });
    });
    const submit = () =>
      tree.root.findByType("form").props.onSubmit({ preventDefault() {} });
    await act(async () => submit());
    assert.match(text(tree), /Total for this new order/);
    assert.equal(
      calls.filter((c) => c.action === "order.visit.create").length,
      0,
    );
    await act(async () => submit());
    assert.match(text(tree), /outcome unknown/);
    await act(async () => submit());
    const creates = calls.filter((c) => c.action === "order.visit.create");
    assert.equal(creates.length, 2);
    assert.deepEqual(creates[0].data, creates[1].data);
    assert.equal(creates[0].data.deliveryKobo, undefined);
    assert.equal(creates[0].data.customerId, undefined);
    assert.match(text(tree), /Awaiting verified customer payment/);
    await act(async () =>
      tree.root
        .findAllByType("button")
        .find((b: any) => b.children.join("").startsWith("Open extra order"))
        .props.onClick(),
    );
    assert.equal(opened, "child");
  } finally {
    if (tree) await act(async () => tree.unmount());
  }
});
test("VISIT-PREP-UI: shared order blocker appears once, busy driver remains ready independently and direct actions resolve the order", async () => {
  let tree: any,
    resolved = "";
  const issue = {
    code: "INSPECTION",
    title: "Cylinder inspection required",
    responsible: "Qualified staff",
    resolution: "Inspect this order",
  };
  const data = {
    orderId: "pending",
    branch: { id: "lagos", name: "Lagos" },
    checkedAt: new Date().toISOString(),
    writesEnabled: true,
    orderReadiness: { ready: false, issues: [issue], reasons: [issue.title] },
    preparationActions: [{ id: "inspection:line", label: "Inspect cylinder" }],
    candidates: [
      {
        id: "driver",
        name: "Busy driver",
        activeOrders: 1,
        readiness: { ready: false, driverReady: true, reasons: [], issues: [] },
      },
    ],
  };
  try {
    await act(async () => {
      tree = create(
        React.createElement(Choices, {
          data,
          loading: false,
          selected: "",
          onSelect() {},
          onRefresh() {},
          onResolveOrder: (id: string) => {
            resolved = id;
          },
        }),
      );
    });
    assert.equal(
      text(tree).split("Cylinder inspection required").length - 1,
      1,
    );
    assert.match(text(tree), /1 active order/);
    assert.doesNotMatch(text(tree), /Blocked drivers/);
    // DSEL amendment: local selection may precede shared order preparation; submission still may not.
    assert.equal(tree.root.findByType("input").props.disabled, false);
    await act(async () =>
      tree.root
        .findAllByType("button")
        .find((b: any) => b.children.join("") === "Inspect cylinder")
        .props.onClick(),
    );
    assert.equal(resolved, "inspection:line");
  } finally {
    if (tree) await act(async () => tree.unmount());
  }
});
