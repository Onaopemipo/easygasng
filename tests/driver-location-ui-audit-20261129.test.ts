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
const temp = await fs.mkdtemp(path.join(os.tmpdir(), "easygas-gps-audit-"));
after(() => fs.rm(temp, { recursive: true, force: true }));
await fs.writeFile(
  path.join(temp, "stubs.tsx"),
  `import React from'react';export const AppState={currentState:'active'};export const Card=p=><card {...p}/>;export const Copy=p=><copy {...p}/>;export const Button=p=><button {...p}/>;export const Feedback=p=><feedback {...p}/>;export const NativeForm=p=><form {...p}/>;export const randomUUID=()=>crypto.randomUUID();export const driverLocationState=async()=>globalThis.gpsAudit.state;export const stopDriverLocation=async()=>{globalThis.gpsAudit.stops++;};export const startDriverLocation=async()=>{};export const fieldQueue=async()=>[];export const syncFieldQueue=async()=>({conflicts:[]});`,
);
await build({
  entryPoints: ["apps/mobile/DriverTripTracking.tsx"],
  outfile: path.join(temp, "component.cjs"),
  bundle: true,
  platform: "node",
  format: "cjs",
  jsx: "automatic",
  plugins: [
    {
      name: "native-audit",
      setup(b) {
        b.onResolve({ filter: /^react(\/.*)?$/ }, (a) => ({
          path: req.resolve(a.path),
          external: true,
        }));
        b.onResolve(
          {
            filter:
              /^(react-native|expo-crypto|\.\/CustomerUI|\.\/Workflows|\.\/driver-location|\.\/field-queue)$/,
          },
          () => ({ path: path.join(temp, "stubs.tsx") }),
        );
      },
    },
  ],
});
const GPS = req(path.join(temp, "component.cjs")).default;
test("DTRACK29-UI-REPRO: current non-consented daily trip exposes GPS off with no enable or consent action; unmount stops recording", async () => {
  let tree: any;
  const old = (globalThis as any).gpsAudit;
  (globalThis as any).gpsAudit = {
    state: { lease: null, error: null },
    stops: 0,
  };
  try {
    await act(async () => {
      tree = create(
        React.createElement(GPS, {
          userId: "qa-driver",
          api: async () => ({
            trip: {
              id: "qa-trip",
              driver_id: "qa-driver",
              location_consent: false,
            },
            vehicles: [],
          }),
        }),
      );
    });
    assert(JSON.stringify(tree.toJSON()).includes("GPS is off for this trip."));
    assert(
      !tree.root
        .findAllByType("button")
        .some((x: any) => /Enable|Renew|consent/i.test(x.props.label)),
    );
    assert(
      !tree.root
        .findAllByType("form")
        .some((x: any) => x.props.action === "trip.start"),
    );
    await act(async () => tree.unmount());
    tree = null;
    assert.equal((globalThis as any).gpsAudit.stops, 1);
    const workspace = await fs.readFile(
      "apps/mobile/DriverWorkspace.tsx",
      "utf8",
    );
    assert.match(
      workspace,
      /tripTab === "Earlier trip" \? \(\s*<DriverTripTracking/,
    );
    assert.match(
      workspace,
      /const \[tripTab, setTripTab\] = useState\("Daily gas"\)/,
    );
  } finally {
    if (tree) await act(async () => tree.unmount());
    (globalThis as any).gpsAudit = old;
  }
});
