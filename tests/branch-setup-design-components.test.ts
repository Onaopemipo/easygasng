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
const dir = await fs.mkdtemp(path.join(os.tmpdir(), "easygas-bs03-"));
after(() => fs.rm(dir, { recursive: true, force: true }));
await fs.writeFile(
  path.join(dir, "ui.tsx"),
  `import React from 'react';export const api=(...a)=>globalThis.branchDesignAPI(...a);export const Notice=p=><p role='alert'>{p.message}</p>;export const Loading=()=>null;export const useModalClose=()=>()=>{};export const money=String;export const Modal=p=><modal {...p}/>;`,
);
await fs.writeFile(
  path.join(dir, "child.tsx"),
  `import React from 'react';export default p=><child {...p}/>;export const RiderMap=p=><mapview {...p}/>;export const OperationsExtensions=p=><operations {...p}/>;export const ActionLoadingIndicator=()=>null;export const DriverAssignmentChoices=()=>null;`,
);
await fs.writeFile(
  path.join(dir, "link.tsx"),
  `import React from 'react';export const WorkspaceAccess=React.createContext(null);export default p=><a {...p}/>;`,
);
await build({
  stdin: {
    contents: `export {DispatchSetupChecklist as Checklist} from './apps/web/components/dispatch-setup';export {default as Centre} from './apps/web/components/dispatch-centre';`,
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
      name: "transport-only",
      setup(b) {
        b.onResolve({ filter: /^react(\/.*)?$/ }, (a) => ({
          path: req.resolve(a.path),
          external: true,
        }));
        b.onResolve({ filter: /^\.\/ui$/ }, () => ({
          path: path.join(dir, "ui.tsx"),
        }));
        b.onResolve({ filter: /^\.\/workspace-link$/ }, () => ({
          path: path.join(dir, "link.tsx"),
        }));
        b.onResolve(
          {
            filter:
              /^\.\/(rider-map|order-tracking|admin-order-details|operations-completion|dispatch-vehicle|dispatch-trip|driver-assignment|easygas-loader)$/,
          },
          () => ({ path: path.join(dir, "child.tsx") }),
        );
      },
    },
  ],
});
const { Checklist, Centre } = req(path.join(dir, "test.cjs"));
const text = (t: any) => JSON.stringify(t.toJSON());
const data = {
  branches: [{ id: "lagos", name: "Synthetic Lagos", active: true }],
  branch: { id: "lagos", name: "Synthetic Lagos", active: true },
  checkedAt: "2026-12-03T01:00:00Z",
  canRegisterVehicle: true,
  canReviewDrivers: true,
  canReviewRelease: true,
  counts: {
    drivers: 3,
    availableDrivers: 2,
    driversOnTrips: 1,
    vehicles: 2,
    approvedVehicles: 1,
  },
  checks: {
    branchActive: true,
    driversAvailable: true,
    vehiclesApproved: true,
    activeTrips: true,
    deliveryEnabled: true,
    deliveryCapacity: true,
    deliveryWindows: true,
    coverageConfigured: true,
    assignmentEnabled: true,
  },
};
const button = (t: any, name: string) =>
  t.root
    .findAllByType("button")
    .find(
      (b: any) =>
        b.props["aria-label"] === name ||
        b.children.some((c: any) => c === name),
    );
test("BS03-COMPACT: one readiness summary, four rows and one assignment entry; trip and fleet actions invoke their original callbacks", async () => {
  let t: any,
    assign = 0,
    fleet = 0,
    trips = 0,
    refresh = 0;
  try {
    await act(async () => {
      t = create(
        React.createElement(Checklist, {
          data,
          loading: false,
          error: "",
          onRefresh() {
            refresh++;
          },
          onBranch() {},
          onFleet() {
            fleet++;
          },
          onAssignVehicle() {
            assign++;
          },
          onManageTrips() {
            trips++;
          },
        }),
      );
    });
    assert.equal(t.root.findAllByType("h2").length, 1);
    assert.equal(t.root.findAllByType("article").length, 4);
    assert.equal(
      t.root.findByProps({ role: "progressbar" }).props["aria-valuenow"],
      4,
    );
    assert.equal(t.root.findAllByType("details").length, 0);
    assert.equal(
      t.root
        .findAllByType("button")
        .filter((b: any) =>
          b.children.some((c: any) => c === "Assign vehicle to driver"),
        ).length,
      1,
    );
    await act(async () =>
      button(t, "Assign vehicle to driver").props.onClick(),
    );
    await act(async () => button(t, "Manage trips").props.onClick());
    await act(async () => button(t, "Review vehicles & trips").props.onClick());
    await act(async () => button(t, "Refresh setup").props.onClick());
    assert.deepEqual([assign, trips, fleet, refresh], [1, 1, 1, 1]);
    assert(!text(t).includes("Only the business owner"));
    assert(text(t).includes("Setup checks do not assign orders"));
  } finally {
    if (t) await act(async () => t.unmount());
  }
});
test("BS03-ATTENTION: missing operational details remain available behind disclosure, release restrictions stay explicit and denied review links never appear", async () => {
  let t: any;
  const partial = {
    ...data,
    canRegisterVehicle: false,
    canReviewDrivers: false,
    canReviewRelease: false,
    checks: {
      ...data.checks,
      vehiclesApproved: false,
      activeTrips: false,
      deliveryEnabled: false,
      deliveryCapacity: false,
      deliveryWindows: false,
      coverageConfigured: false,
      assignmentEnabled: false,
    },
  };
  try {
    await act(async () => {
      t = create(
        React.createElement(Checklist, {
          data: partial,
          loading: false,
          error: "",
          onRefresh() {},
          onBranch() {},
          onFleet() {},
          onAssignVehicle() {},
        }),
      );
    });
    assert.equal(
      t.root.findByProps({ role: "progressbar" }).props["aria-valuenow"],
      2,
    );
    assert.equal(t.root.findByType("details").props.open, undefined);
    assert(text(t).includes("Setup cannot enable it"));
    assert(text(t).includes("View missing requirements"));
    assert(
      !t.root
        .findAllByType("a")
        .some((a: any) =>
          ["/admin/drivers", "/admin/readiness"].includes(a.props.href),
        ),
    );
    assert(
      t.root
        .findAllByType("a")
        .some(
          (a: any) =>
            a.props.href ===
            "/admin/settings?scope=lagos&category=Delivery%20%26%20Dispatch",
        ),
    );
    assert(
      text(t).includes(
        "Ask an Admin or a user with Manage vehicles permission",
      ),
    );
  } finally {
    if (t) await act(async () => t.unmount());
  }
});
test("BS03-UNKNOWN: initial loading, errors and branchless snapshots never imply ready state or expose an assignment entry", async () => {
  let t: any;
  const common = {
    loading: true,
    error: "",
    onRefresh() {},
    onBranch() {},
    onFleet() {},
    onAssignVehicle() {},
  };
  try {
    await act(async () => {
      t = create(React.createElement(Checklist, { ...common, data: null }));
    });
    assert.equal(t.root.findAllByProps({ role: "progressbar" }).length, 0);
    assert(!button(t, "Assign vehicle to driver"));
    assert.equal(button(t, "Refresh setup").props.disabled, true);
    await act(async () =>
      t.update(
        React.createElement(Checklist, {
          ...common,
          loading: false,
          data: null,
          error: "Synthetic unavailable",
        }),
      ),
    );
    assert(text(t).includes("Synthetic unavailable"));
    assert(!text(t).includes("Branch setup ready"));
    await act(async () =>
      t.update(
        React.createElement(Checklist, {
          ...common,
          loading: false,
          data: { ...data, branch: null, counts: null, checks: null },
        }),
      ),
    );
    assert(text(t).includes("Select one branch"));
    assert.equal(t.root.findAllByType("article").length, 0);
    assert(!button(t, "Assign vehicle to driver"));
  } finally {
    if (t) await act(async () => t.unmount());
  }
});
test("BS03-INTEGRATION: Branch setup has no extra card/header/actions; existing assignment and trip modals open independently without remounting the daily queue", async () => {
  let t: any;
  const old = {
    window: (globalThis as any).window,
    document: (globalThis as any).document,
    api: (globalThis as any).branchDesignAPI,
  };
  (globalThis as any).window = {
    location: { hash: "" },
    addEventListener() {},
    removeEventListener() {},
  };
  (globalThis as any).document = {
    visibilityState: "visible",
    addEventListener() {},
    removeEventListener() {},
  };
  const requests: string[] = [];
  (globalThis as any).branchDesignAPI = async (a: string) => {
    requests.push(a);
    if (a.startsWith("dispatch.setup")) return data;
    if (a.startsWith("dispatch.centre"))
      return {
        observedAt: data.checkedAt,
        kpis: {},
        rows: [],
        drivers: [],
        counts: {},
        branches: [],
        areas: [],
        windows: [],
        operations: {},
      };
    if (a.startsWith("daily.summary")) return { enabled: true, runs: [] };
    if (a.startsWith("dispatch.vehicle.options"))
      return { drivers: [], vehicles: [] };
    if (a.startsWith("daily.fulfilment"))
      return { run: null, queue: [], alerts: [] };
    return {};
  };
  try {
    await act(async () => {
      t = create(
        React.createElement(Centre, {
          user: { id: "owner", role: "owner", branchId: "lagos" },
        }),
      );
    });
    await act(async () => button(t, "Branch setup").props.onClick());
    assert.equal(
      t.root
        .findAllByType("h2")
        .filter((h: any) => h.children.join("") === "Branch setup").length,
      1,
    );
    assert.equal(
      t.root
        .findAllByType("button")
        .filter((b: any) =>
          b.children.some((c: any) => c === "Assign vehicle to driver"),
        ).length,
      1,
    );
    await act(async () =>
      button(t, "Assign vehicle to driver").props.onClick(),
    );
    let child = t.root
      .findAllByType("child")
      .find((c: any) => c.props.onManageTrip);
    assert(child);
    await act(async () => child.props.onClose());
    await act(async () => button(t, "Manage trips").props.onClick());
    child = t.root.findAllByType("child").find((c: any) => c.props.onResolve);
    assert(child);
    await act(async () => child.props.onClose());
    assert.equal(
      requests.filter((a) => a.startsWith("daily.fulfilment")).length,
      1,
    );
  } finally {
    if (t) await act(async () => t.unmount());
    Object.assign(globalThis, {
      window: old.window,
      document: old.document,
      branchDesignAPI: old.api,
    });
  }
});
