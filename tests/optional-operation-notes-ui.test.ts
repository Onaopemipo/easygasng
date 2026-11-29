import test, { after } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { createRequire } from "node:module";
import { build } from "esbuild";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { OrderStatusAction } from "../apps/web/components/admin-order-details";
import { ActionForm } from "../apps/web/components/workflows";
import { OperationForm } from "../apps/web/components/operations-completion";
import { ServiceForm } from "../apps/web/components/professional-services";
const render = (Component: any, props: any) =>
  renderToStaticMarkup(React.createElement(Component, props));
const field = (html: string, name: string) =>
  html.match(
    new RegExp('<(?:input|textarea)[^>]*name="' + name + '"[^>]*>'),
  )?.[0] ?? "";
test("ONOTE-WEB: actual admin and shared web forms label routine notes optional while cancellation, reassignment, safety evidence and rejected service concerns remain required", () => {
  const base = {
    order: { id: "synthetic", status: "placed", tracking_version: 1 },
    drivers: [],
    onDone() {},
  };
  let html = render(OrderStatusAction, base);
  assert(field(html, "note"));
  assert.doesNotMatch(field(html, "note"), /required|minLength/i);
  assert.match(html, /Operational note.*optional/);
  html = render(OrderStatusAction, {
    ...base,
    order: { ...base.order, status: "delivered" },
  });
  assert.match(field(html, "note"), /required/);
  for (const Component of [ActionForm, OperationForm]) {
    html = render(Component, {
      title: "Assign",
      action: "dispatch.assign",
      fields: [{ name: "reason", label: "Operational note" }],
    });
    assert.doesNotMatch(field(html, "reason"), /required/);
    assert.match(html, /optional/);
    html = render(Component, {
      title: "Reassign",
      action: "dispatch.reassign",
      fields: [{ name: "reason", label: "Reassignment reason" }],
    });
    assert.match(field(html, "reason"), /required/);
    html = render(Component, {
      title: "Load",
      action: "bulk.load.issue",
      fields: [{ name: "reason", label: "Actual loading evidence" }],
    });
    assert.match(field(html, "reason"), /required/);
  }
  for (const accepted of [true, false]) {
    html = render(ServiceForm, {
      title: "Service receipt",
      action: "booking.acknowledge",
      send: async () => ({}),
      fields: [
        {
          name: "accepted",
          label: "Accept",
          type: "checkbox",
          value: accepted,
        },
        { name: "notes", label: "Comment" },
      ],
    });
    assert.equal(field(html, "notes").includes("required"), !accepted);
  }
});
const req = createRequire(path.resolve("tests/native-renderer/package.json")),
  NativeReact = req("react"),
  { create, act } = req("react-test-renderer");
(globalThis as any).IS_REACT_ACT_ENVIRONMENT = true;
const dir = await fs.mkdtemp(
  path.join(os.tmpdir(), "easygas-optional-note-ui-"),
);
after(() => fs.rm(dir, { recursive: true, force: true }));
const host = path.join(dir, "host.tsx");
await fs.writeFile(
  host,
  (await fs.readFile("tests/helpers/native-host-shim.tsx", "utf8")) +
    `\nexport const Feedback=Text,ContextSheet=View,NextList=View,NextIcon=View,NextRow=View;export const FocusedFormContext=React.createContext(true),ScreenTitleContext=React.createContext(null),usePrivateReadCache=()=>null;`,
);
await build({
  entryPoints: ["apps/mobile/Workflows.tsx"],
  outfile: path.join(dir, "forms.cjs"),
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
        b.onResolve(
          {
            filter:
              /^(react-native|expo-.*|\.\/(CustomerUI|theme|typography|surfaces|ContextSheet|EasyGasLoader|MobileNextUI))$/,
          },
          () => ({ path: host }),
        );
      },
    },
  ],
});
const { NativeForm } = req(path.join(dir, "forms.cjs"));
const press = async (tree: any) => {
  const button = tree.root
    .findAllByType("Pressable")
    .find((n: any) =>
      n.findAllByType("Text").some((x: any) => x.props.children === "Continue"),
    );
  assert(button);
  await act(async () => button.props.onPress());
};
test("ONOTE-NATIVE: real mobile form submits blank routine notes, keeps other required fields and switches consent notes from required to optional only after acceptance", async () => {
  let tree: any;
  const calls: any[] = [];
  const api = async (a: string, d: any) => {
    calls.push({ a, d });
    return { ok: true };
  };
  try {
    await act(async () => {
      tree = create(
        NativeReact.createElement(NativeForm, {
          api,
          action: "dispatch.assign",
          title: "Assign",
          fields: [
            { name: "driverId", label: "Driver" },
            { name: "reason", label: "Operational note" },
          ],
        }),
      );
    });
    await press(tree);
    assert.equal(calls.length, 0);
    assert.match(JSON.stringify(tree.toJSON()), /Enter Driver/);
    await act(async () =>
      tree.root.findAllByType("TextInput")[0].props.onChangeText("driver"),
    );
    await press(tree);
    assert.equal(calls.length, 1);
    assert.equal(calls[0].d.reason, "");
    assert.match(calls[0].d.operationKey, /^[a-f0-9-]{36}$/);
    await act(async () => tree.unmount());
    await act(async () => {
      tree = create(
        NativeReact.createElement(NativeForm, {
          api,
          action: "booking.acknowledge",
          title: "Confirm service",
          fields: [
            { name: "accepted", label: "Accept", type: "checkbox" },
            { name: "notes", label: "Concern" },
          ],
        }),
      );
    });
    await press(tree);
    assert.equal(calls.length, 1);
    assert.match(JSON.stringify(tree.toJSON()), /Enter Concern/);
    await act(async () =>
      tree.root.findByType("Switch").props.onValueChange(true),
    );
    await press(tree);
    assert.equal(calls.length, 2);
    assert.equal(calls[1].d.accepted, true);
    assert.equal(calls[1].d.notes, "");
  } finally {
    if (tree) await act(async () => tree.unmount());
  }
});
