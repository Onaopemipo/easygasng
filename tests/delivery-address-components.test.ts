import test, { after } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { createRequire } from "node:module";
import { build } from "esbuild";

import { deliveryAddressKey } from "../packages/business-rules/src/delivery-pin";

const req = createRequire(path.resolve("tests/native-renderer/package.json")),
  React = req("react"),
  { create, act } = req("react-test-renderer");
(globalThis as any).IS_REACT_ACT_ENVIRONMENT = true;
const dir = await fs.mkdtemp(
  path.join(os.tmpdir(), "easygas-seam-components-"),
);
after(() => fs.rm(dir, { force: true, recursive: true }));
const host = path.join(dir, "host.tsx");
await fs.writeFile(
  host,
  `import React from 'react';export const View=({children,...p})=><section {...p}>{children}</section>;export const Text=({children,...p})=><p {...p}>{children}</p>;export const Copy=Text;export const Card=View;export const ActionLoadingIndicator=View;export const api=async()=>globalThis.seamLookup?globalThis.seamLookup():globalThis.seamProfile;export const Title=Text;export const Feedback=Text;export const NativeForm=p=><form {...p}/>;export const FieldCaption=Text;export const TextInput=p=><input {...p}/>;export const Switch=p=><input type="checkbox" {...p}/>;export const Button=({label,...p})=><button {...p}>{label}</button>;export const Platform={OS:'android'};export const useTheme=()=>({colors:{text:'#123e30',surface:'#fff',border:'#ddd'}});export const Accuracy={High:6};export const requestForegroundPermissionsAsync=async()=>globalThis.seamPermission;export const getCurrentPositionAsync=async()=>globalThis.seamPosition;`,
);
const leaflet = path.join(dir, "leaflet.ts");
await fs.writeFile(
  leaflet,
  `export const map=()=>({setView(){return this},getZoom(){return 17},on(event,fn){globalThis.seamMapClick=fn;return this},remove(){}});export const tileLayer=()=>({on(event,fn){globalThis.seamTileError=fn;return this},addTo(){return this}});export const circleMarker=()=>({addTo(){return this},remove(){}});`,
);
async function component(file: string, name: string) {
  await build({
    entryPoints: [file],
    outfile: path.join(dir, name + ".cjs"),
    bundle: true,
    platform: "node",
    format: "cjs",
    jsx: "automatic",
    loader: { ".css": "empty" },
    plugins: [
      {
        name: "test-host",
        setup(b) {
          b.onResolve({ filter: /^react(\/.*)?$/ }, (a) => ({
            path: req.resolve(a.path),
            external: true,
          }));
          b.onResolve(
            {
              filter:
                /^(react-native|expo-location|\.\/(CustomerUI|theme|typography|Workflows|ui|easygas-loader))$/,
            },
            () => ({ path: host }),
          );
          b.onResolve({ filter: /^react-native-maps$/ }, () => ({
            path: "react-native-maps",
            external: true,
          }));
          b.onResolve({ filter: /^leaflet$/ }, () => ({ path: leaflet }));
        },
      },
    ],
  });
  return req(path.join(dir, name + ".cjs")).default;
}
const NativePin = await component(
  "apps/mobile/DeliveryPinPicker.tsx",
  "native-pin",
);
const WebPin = await component(
  "apps/web/components/delivery-pin-picker.tsx",
  "web-pin",
);
const street = "27 Synthetic Street",
  zone = "Victoria Island";
const button = (tree: any, label: string) =>
  tree.root
    .findAllByType("button")
    .find((n: any) => n.children.join("") === label);
const checkbox = (tree: any) =>
  tree.root
    .findAllByType("input")
    .find((n: any) => n.props.type === "checkbox");
const outside = { latitude: -27.63705, longitude: 152.85417 };
const inside = { latitude: 6.43, longitude: 3.42 };

for (const native of [false, true])
  test(`ADDR29-${native ? "NATIVE" : "WEB"}: overseas ordering finds the typed address, requires confirmation, ignores stale lookups and keeps manual fallback`, async () => {
    let tree: any;
    const changes: any[] = [],
      calls: any[] = [];
    let release: ((x: any) => void) | undefined;
    const result = {
      suggestions: [
        {
          ...inside,
          label: "27 Adeola Odeku Street, Victoria Island, Lagos, Nigeria",
          precision: "building",
        },
      ],
      attribution: "OpenStreetMap",
    };
    const lookup = async (street: string, zone: string) => {
      calls.push({ street, zone });
      return result;
    };
    (globalThis as any).seamProfile = result;
    const C = native ? NativePin : WebPin,
      props = { street, zone, onChange: (v: any) => changes.push(v), lookup };
    const invoke = (label: string) =>
      button(tree, label).props[native ? "onPress" : "onClick"]();
    const wait = () =>
      act(async () => {
        await new Promise((r) => setTimeout(r, 1350));
      });
    (globalThis as any).seamPermission = { granted: true };
    (globalThis as any).seamPosition = { coords: outside };
    let gps = 0;
    Object.defineProperty(globalThis, "navigator", {
      configurable: true,
      value: {
        geolocation: {
          getCurrentPosition(ok: any) {
            gps++;
            ok({ coords: outside });
          },
        },
      },
    });
    try {
      await act(async () => {
        tree = create(React.createElement(C, props), {
          createNodeMock: () => ({}),
        });
      });
      await wait();
      assert.equal(gps, 0, "address lookup never requests ordering-device GPS");
      assert.equal(
        changes.length,
        0,
        "suggestion is never automatically confirmed",
      );
      assert.equal(checkbox(tree).props.disabled, false);
      assert.match(JSON.stringify(tree.toJSON()), /Check the suggested/);
      await act(async () => {
        native
          ? checkbox(tree).props.onValueChange(true)
          : checkbox(tree).props.onChange({ target: { checked: true } });
      });
      const pin = changes.at(-1);
      assert.deepEqual(pin, {
        ...inside,
        confirmed: true,
        addressKey: deliveryAddressKey(street, zone),
      });
      await act(async () =>
        tree.update(React.createElement(C, { ...props, value: pin })),
      );
      await act(async () => invoke("Use my current location"));
      assert.match(
        JSON.stringify(tree.toJSON()),
        /You can order from anywhere/,
      );
      assert.equal(
        checkbox(tree).props[native ? "value" : "checked"],
        true,
        "overseas GPS cannot replace confirmed Lagos pin",
      );
      await act(async () =>
        tree.update(
          React.createElement(C, {
            ...props,
            street: "A changed Lagos address",
            value: pin,
          }),
        ),
      );
      assert.equal(checkbox(tree).props[native ? "value" : "checked"], false);
      assert.equal(checkbox(tree).props.disabled, true);
      await act(async () => tree.unmount());
      tree = null;
      // A delayed result for the prior address must never become a new address pin.
      const pending = () =>
        new Promise((r) => {
          release = r;
        });
      (globalThis as any).seamLookup = pending;
      const delayed = { ...props, lookup: pending };
      await act(async () => {
        tree = create(React.createElement(C, delayed), {
          createNodeMock: () => ({}),
        });
      });
      await wait();
      await act(async () =>
        tree.update(
          React.createElement(C, {
            ...delayed,
            street: "Different address after request",
          }),
        ),
      );
      await act(async () => {
        release?.(result);
      });
      assert.equal(checkbox(tree).props.disabled, true);
    } finally {
      if (tree) await act(async () => tree.unmount());
      delete (globalThis as any).seamLookup;
    }
  });
