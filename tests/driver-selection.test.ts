import {reviewedCurrentSourceHash} from "../scripts/lib/reviewed-current-source.mjs";
import test, { after } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { createRequire } from "node:module";
import { build } from "esbuild";
import { createHash } from "node:crypto";
import { dispatchJourneyFixture } from "./helpers/dispatch-journey-fixture";
import { reviewedDriverSelectionSourceHash } from "../scripts/lib/reviewed-driver-selection-source.mjs";
const req = createRequire(path.resolve("tests/native-renderer/package.json")),
  React = req("react"),
  { create, act } = req("react-test-renderer");
(globalThis as any).IS_REACT_ACT_ENVIRONMENT = true;
const dir = await fs.mkdtemp(path.join(os.tmpdir(), "easygas-driver-choice-"));
after(() => fs.rm(dir, { recursive: true, force: true }));
await fs.writeFile(
  path.join(dir, "ui.tsx"),
  `import React from 'react';export const api=()=>{throw Error('Selection must not call an API')};export const Notice=({message})=><p role="status">{message}</p>;`,
);
await build({
  stdin: {
    contents: `export {DriverAssignmentChoices as Choices} from './apps/web/components/driver-assignment';`,
    resolveDir: process.cwd(),
    loader: "tsx",
  },
  outfile: path.join(dir, "ui.cjs"),
  bundle: true,
  format: "cjs",
  platform: "node",
  jsx: "automatic",
  plugins: [
    {
      name: "ui",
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
const { Choices } = req(path.join(dir, "ui.cjs"));
const data: any = {
  orderId: "order",
  reference: "Synthetic selection",
  version: 1,
  branch: { id: "lagos", name: "Lagos" },
  checkedAt: "2026-11-25T00:00:00Z",
  writesEnabled: true,
  orderReadiness: {
    ready: false,
    issues: [
      {
        code: "COVERAGE",
        title: "Confirm the actual delivery address",
        responsible: "Dispatch",
        resolution: "Confirm coverage",
      },
    ],
    reasons: ["Coverage pending"],
  },
  preparationActions: [{ id: "coverage", label: "Confirm address coverage" }],
  candidates: [
    {
      id: "ready",
      name: "Ready driver",
      readiness: { driverReady: true, ready: false, reasons: [], issues: [] },
    },
    {
      id: "blocked",
      name: "Blocked driver",
      readiness: {
        driverReady: false,
        ready: false,
        reasons: ["No active trip"],
        issues: [],
      },
    },
  ],
};
test("DSEL-CHOICE: a ready driver can be selected by its labelled radio while order preparation is pending, with visible selected state and a separate order warning", async () => {
  let tree: any,
    selected = "",
    resolved = "";
  const props = {
    data,
    loading: false,
    selected,
    onSelect: (id: string) => {
      selected = id;
    },
    onRefresh() {},
    onResolveOrder: (id: string) => {
      resolved = id;
    },
  };
  try {
    await act(async () => {
      tree = create(React.createElement(Choices, props));
    });
    const radio = tree.root.findAllByType("input")[0];
    assert.equal(radio.props.disabled, false);
    assert.equal(radio.props["aria-label"], "Ready driver");
    assert(radio.props["aria-describedby"]);
    await act(async () => radio.props.onChange());
    assert.equal(selected, "ready");
    await act(async () =>
      tree.update(React.createElement(Choices, { ...props, selected })),
    );
    assert.equal(tree.root.findAllByType("input")[0].props.checked, true);
    const text = JSON.stringify(tree.toJSON());
    assert.match(text, /Selected/);
    assert.match(text, /before you can assign/);
    assert(
      tree.root
        .findAllByType("article")[0]
        .props.className.includes("is-selected"),
    );
    assert.equal(tree.root.findAllByType("input")[1].props.disabled, true);
    await act(async () =>
      tree.root
        .findAllByType("button")
        .find((b: any) => b.children.join("") === "Confirm address coverage")
        .props.onClick(),
    );
    assert.equal(resolved, "coverage");
    for (const change of [
      { data: { ...data, writesEnabled: false } },
      { loading: true },
      { disabled: true },
    ]) {
      await act(async () =>
        tree.update(React.createElement(Choices, { ...props, ...change })),
      );
      assert(
        tree.root.findByType("fieldset").props.disabled ||
          tree.root.findAllByType("input").every((r: any) => r.props.disabled),
      );
    }
  } finally {
    if (tree) await act(async () => tree.unmount());
  }
});
test("DSEL-GUARD: choosing a driver does not clear coverage or make assignment succeed; real server rejection persists until genuine current coverage confirmation", async () => {
  const env = { ...process.env };
  const f = await dispatchJourneyFixture();
  try {
    const o = await f.make(true, "wallet");
    await f.transition(o, "accepted");
    await f.transition(o, "preparing");
    await f.start();
    const d = await f.call("owner", "dispatch.candidates", { orderId: o.id });
    assert.equal(d.orderReadiness.ready, false);
    assert.equal(
      d.candidates.find((c: any) => c.id === f.actors.driver.id).readiness
        .driverReady,
      true,
    );
    await assert.rejects(() => f.assign(o), /coverage|address/i);
    assert.equal((await f.snapshot(o.id)).driver_id, null);
    await f.call("owner", "delivery.coverage.confirm", {
      orderId: o.id,
      reason:
        "Synthetic current address verified against approved branch coverage",
    });
    await f.assign(o);
    assert.equal((await f.snapshot(o.id)).driver_id, f.actors.driver.id);
  } finally {
    await f.db.close?.();
    process.env = env;
  }
});
test("DSEL-SOURCE: only the reviewed shared picker and its scoped style change; historical baseline claims cannot be altered", async () => {
  const r = JSON.parse(
    await fs.readFile(
      "docs/driver-selection/reviewed-source-changes.json",
      "utf8",
    ),
  );
  assert.deepEqual(Object.keys(r.files).sort(), [
    "apps/web/app/product-ui.css",
    "apps/web/components/driver-assignment.tsx",
  ]);
  for (const [file, old] of Object.entries(r.baseline)) {
    assert.equal(
      await reviewedCurrentSourceHash(file, await reviewedDriverSelectionSourceHash(file, old)),
      createHash("sha256")
        .update(await fs.readFile(file))
        .digest("hex"),
    );
    await assert.rejects(
      () => reviewedDriverSelectionSourceHash(file, "0".repeat(64)),
      /historical baseline/,
    );
  }
});
