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
  `import React from'react';export const AppState={currentState:'active'};export const Card=p=><card {...p}/>;export const Copy=p=><copy {...p}/>;export const Button=p=><button {...p}/>;export const Feedback=p=><feedback {...p}/>;export const NativeForm=p=><form {...p}/>;export const randomUUID=()=>crypto.randomUUID();export const driverLocationState=async()=>globalThis.gpsAudit.state;export const stopDriverLocation=async()=>{globalThis.gpsAudit.stops++;};export const startDriverLocation=async(userId,trip)=>{globalThis.gpsAudit.state.lease={userId,tripId:trip.id,mode:"foreground"};};export const fieldQueue=async()=>[];export const syncFieldQueue=async()=>({conflicts:[]});`,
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
test("DTRACK29-UI-REPRO: repaired daily controls opt in once and remain mounted when hidden by navigation; logout/unmount still stops", async () => {
  let tree: any;
  const old = (globalThis as any).gpsAudit;
  (globalThis as any).gpsAudit = {
    state: { lease: null, error: null },
    stops: 0,
  };
  const calls: any[] = [];
  const trip = {
    id: "qa-trip",
    driver_id: "qa-driver",
    version: 2,
    location_consent: false,
  };
  const api = async (action: string, input: any) => {
    calls.push({ action, input });
    if (action === "trip.location.enable") {
      assert.equal(input.consent, true);
      assert.equal(input.version, 2);
      trip.location_consent = true;
    }
    return { trip, dailyRun: true, vehicles: [] };
  };
  try {
    await act(async () => {
      tree = create(React.createElement(GPS, { userId: "qa-driver", api, enabled: false }));
    });
    assert.equal(calls.length, 0, "Do not read driver location before restricted workspace bootstrap");
    assert.equal((globalThis as any).gpsAudit.stops, 1);
    await act(async () => tree.update(React.createElement(GPS, { userId: "qa-driver", api, enabled: true })));
    assert(!tree.root.findAllByType("form").length);
    const enable = tree.root
      .findAllByType("button")
      .find((b: any) => b.props.label === "Enable driver location");
    assert(enable);
    await act(async () => enable.props.onPress());
    assert.equal(
      calls.filter((x) => x.action === "trip.location.enable").length,
      1,
    );
    assert((globalThis as any).gpsAudit.state.lease);
    await act(async () =>
      tree.update(
        React.createElement(GPS, { userId: "qa-driver", api, visible: false }),
      ),
    );
    assert.equal((globalThis as any).gpsAudit.stops, 1);
    assert.equal(tree.toJSON(), null);
    await act(async () =>
      tree.update(
        React.createElement(GPS, { userId: "qa-driver", api, visible: true }),
      ),
    );
    assert.equal((globalThis as any).gpsAudit.stops, 1);
    const source = await fs.readFile("apps/mobile/DriverWorkspace.tsx", "utf8");
    assert(source.includes("enabled={!!snapshot && !revoked}"));
    assert.equal((source.match(/<DriverTripTracking/g) || []).length, 1);
    assert(
      !/tripTab === "Earlier trip" \? \(\s*<DriverTripTracking/.test(source),
    );
    await act(async () => tree.unmount());
    tree = null;
    assert.equal((globalThis as any).gpsAudit.stops, 2);
  } finally {
    if (tree) await act(async () => tree.unmount());
    (globalThis as any).gpsAudit = old;
  }
});
