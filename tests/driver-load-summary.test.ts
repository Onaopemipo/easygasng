import {reviewedCurrentSourceHash} from "../scripts/lib/reviewed-current-source.mjs";
import test, { after } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { createRequire } from "node:module";
import { build } from "esbuild";
import { createHash } from "node:crypto";
import { reviewedDriverLoadSourceHash } from "../scripts/lib/reviewed-driver-load-source.mjs";
const req = createRequire(path.resolve("tests/native-renderer/package.json")),
  React = req("react"),
  { create, act } = req("react-test-renderer");
(globalThis as any).IS_REACT_ACT_ENVIRONMENT = true;
const dir = await fs.mkdtemp(path.join(os.tmpdir(), "easygas-load-summary-"));
after(() => fs.rm(dir, { recursive: true, force: true }));
const stub = path.join(dir, "stub.tsx");
await fs.writeFile(
  stub,
  `import React from 'react';export const View=({children,...props})=><section {...props}>{children}</section>;export const Text=({children,...props})=><p {...props}>{children}</p>;export const useTheme=()=>({colors:globalThis.loadColors??{text:'#123e30',surface:'#fff',border:'#ddd'}});`,
);
await build({
  entryPoints: ["apps/mobile/DriverPickupSummary.tsx"],
  outfile: path.join(dir, "summary.cjs"),
  bundle: true,
  platform: "node",
  format: "cjs",
  jsx: "automatic",
  plugins: [
    {
      name: "native-host",
      setup(b) {
        b.onResolve({ filter: /^react(\/.*)?$/ }, (a) => ({
          path: req.resolve(a.path),
          external: true,
        }));
        b.onResolve(
          { filter: /^(react-native|\.\/(typography|theme))$/ },
          () => ({ path: stub }),
        );
      },
    },
  ],
});
const { default: Summary, pickupSummaryRows } = req(
  path.join(dir, "summary.cjs"),
);
const order = {
  manifest: {
    items: [],
    serials: [],
    gas: [{ id: "private-line-id", grams: "6000", capacity_grams: "12500" }],
  },
};
test("DLOAD-RENDER: driver sees 6kg gas, not internal JSON/IDs/capacity; empty and dark-theme states remain legible", async () => {
  const original = JSON.stringify(order);
  let tree: any;
  for (const colors of [
    { text: "#123e30", surface: "#fff", border: "#ddd" },
    { text: "#fff", surface: "#123e30", border: "#586d61" },
  ]) {
    (globalThis as any).loadColors = colors;
    await act(async () => {
      tree = create(React.createElement(Summary, { order, refill: true }));
    });
    const value = JSON.stringify(tree.toJSON());
    assert.match(value, /6 kg gas/);
    assert.match(value, /Load for this delivery/);
    assert.doesNotMatch(
      value,
      /private-line-id|12500|capacity_grams|"items"|"serials"/,
    );
    assert(
      tree.root
        .findAllByType("p")
        .every((n: any) => n.props.style.color === colors.text),
    );
    await act(async () => tree.unmount());
  }
  await act(async () => {
    tree = create(React.createElement(Summary, { order: {}, refill: true }));
  });
  assert.match(JSON.stringify(tree.toJSON()), /Load details unavailable/);
  assert.doesNotMatch(JSON.stringify(tree.toJSON()), /0 kg/);
  await act(async () => tree.unmount());
  assert.equal(JSON.stringify(order), original);
});
test("DLOAD-DATA: exact gas grams, named product units and legitimate product serials render; unknown quantities and customer-refill serials are not invented", () => {
  assert.deepEqual(pickupSummaryRows(order, true), ["6 kg gas"]);
  const products = {
    items: [{ product_id: "private-product-id", name: "Regulator" }],
    manifest: {
      gas: [{ grams: "1250" }],
      items: [{ product_id: "private-product-id", quantity: 2 }],
      serials: ["CYL-007"],
    },
  };
  assert.deepEqual(pickupSummaryRows(products, false), [
    "1.25 kg gas",
    "2 × Regulator",
    "Cylinder serial: CYL-007",
  ]);
  assert.deepEqual(
    pickupSummaryRows(
      {
        manifest: {
          gas: [{ grams: "bad" }, { grams: -1 }],
          items: [],
          serials: ["customer-cylinder"],
        },
      },
      true,
    ),
    [],
  );
  assert.deepEqual(
    pickupSummaryRows(
      {
        manifest: {
          gas: [],
          items: [{ product_id: "private", quantity: 1 }],
          serials: [],
        },
      },
      false,
    ),
    ["1 × Product"],
  );
});
test("DLOAD-WIRING: native details use readable summary and short instructions while explicit load confirmation sends the untouched canonical manifest atomically with departure (SEAM-08 supersedes routine pickup note)", async () => {
  const source = await fs.readFile("apps/mobile/DriverWorkspace.tsx", "utf8");
  assert.match(
    source,
    /<DriverPickupSummary order=\{order\} refill=\{refill\} \/>/,
  );
  assert.doesNotMatch(
    source,
    /JSON\.stringify\(order\.manifest\)|Customer cylinder registration is not required\.|Acceptance and pickup are separate steps|kg capacity/,
  );
  assert.match(source, /<DriverDeparture/);
  assert.match(source, /run\("driver.depart"/);
  const depart=await fs.readFile("apps/mobile/DriverDeparture.tsx","utf8");
  assert.match(depart,/manifest: order\.manifest/);assert.match(depart,/loadConfirmed: true/);

});
test("DLOAD-SOURCE: prior native acceptance hash remains authoritative, exact current presentation scope is reviewed and altered baselines rejected", async () => {
  const r = JSON.parse(
      await fs.readFile(
        "docs/driver-load-summary/reviewed-source-changes.json",
        "utf8",
      ),
    ),
    a = JSON.parse(
      await fs.readFile(
        "docs/assignment-acceptance/reviewed-source-changes.json",
        "utf8",
      ),
    );
  assert.deepEqual(Object.keys(r.files), ["apps/mobile/DriverWorkspace.tsx"]);
  for (const [f, baseline] of Object.entries(r.baseline)) {
    assert.equal(baseline, a.mobileFiles[f]);
    assert.equal(
      await reviewedCurrentSourceHash(f, await reviewedDriverLoadSourceHash(f, baseline)),
      createHash("sha256")
        .update(await fs.readFile(f))
        .digest("hex"),
    );
    await assert.rejects(
      () => reviewedDriverLoadSourceHash(f, "0".repeat(64)),
      /historical baseline/,
    );
  }
  for (const [f, h] of Object.entries(r.additions))
    assert.equal(
      createHash("sha256")
        .update(await fs.readFile(f))
        .digest("hex"),
      await reviewedCurrentSourceHash(f, h),
    );
});
