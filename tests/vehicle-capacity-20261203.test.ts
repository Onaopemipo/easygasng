import test, { after } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs/promises";
import path from "node:path";
import os from "node:os";
import { createRequire } from "node:module";
import { build } from "esbuild";
import { setup } from "./helpers/daily-delivery-fixture";
import { one } from "../apps/web/lib/db";
const req = createRequire(path.resolve("tests/native-renderer/package.json")),
  React = req("react"),
  { create, act } = req("react-test-renderer");
(globalThis as any).IS_REACT_ACT_ENVIRONMENT = true;
const dir = await fs.mkdtemp(path.join(os.tmpdir(), "easygas-vc03-"));
after(() => fs.rm(dir, { recursive: true, force: true }));
await fs.writeFile(
  path.join(dir, "ui.tsx"),
  `import React from 'react';export const api=(...a)=>globalThis.capacityAPI(...a);export const Notice=p=><p role='alert'>{p.message}</p>;export const Loading=()=>null;export const money=String;const C=React.createContext(null);export const useModalClose=()=>React.useContext(C);export const Modal=p=><C.Provider value={p.onClose}><section role='dialog' aria-label={p.title}>{p.children}</section></C.Provider>;`,
);
await build({
  stdin: {
    contents: `export {default as Day} from './apps/web/components/daily-delivery';export {FleetWorkspace as Fleet} from './apps/web/components/fleet-workspace';`,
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
      name: "transport-only",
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
const { Day, Fleet } = req(path.join(dir, "ui.cjs"));
const props = {
  user: { id: "owner", role: "owner", branchId: "lagos" },
  branch: "lagos",
  onChange() {},
};
const base = {
  id: "RUN",
  version: 1,
  state: "active",
  label: "Synthetic van",
  driver_name: "Synthetic driver",
  opening_grams: 30000,
  added_grams: 0,
  supplied_grams: 0,
  committed_grams: 5000,
  capacity_grams: 30000,
};
const contents = (t: any) => JSON.stringify(t.toJSON());
const button = (t: any, label: string) =>
  t.root
    .findAllByType("button")
    .find(
      (b: any) =>
        b.props["aria-label"] === label || b.children.join("") === label,
    );
async function submit(t: any, kg: string) {
  const orig = globalThis.FormData;
  (globalThis as any).FormData = class {
    get(k: string) {
      return k === "kg"
        ? kg
        : k === "password"
          ? "Synthetic-only-password"
          : "";
    }
  };
  try {
    await act(async () =>
      t.root
        .findByType("form")
        .props.onSubmit({
          preventDefault() {},
          currentTarget: { elements: { namedItem: () => ({ value: "" }) } },
        }),
    );
  } finally {
    globalThis.FormData = orig;
  }
}
test("VC03-FULL: full, over-limit and unknown vehicle capacity disable additional gas with readable guidance and no impossible min/max range", async () => {
  const prior = (globalThis as any).capacityAPI;
  try {
    for (const [capacity, message] of [
      [30000, "No remaining vehicle capacity"],
      [29000, "Recorded gas exceeds"],
      [undefined, "capacity is unavailable"],
    ] as const) {
      let t: any;
      const writes: any[] = [];
      (globalThis as any).capacityAPI = async (a: string, d: any) => {
        if (d) writes.push([a, d]);
        return a.startsWith("daily.summary")
          ? { enabled: true, runs: [{ ...base, capacity_grams: capacity }] }
          : { drivers: [], vehicles: [] };
      };
      try {
        await act(async () => {
          t = create(React.createElement(Day, props));
        });
        assert.equal(button(t, "Add gas").props.disabled, true);
        assert(contents(t).includes(message));
        assert.equal(
          t.root.findByProps({ href: "/admin/vehicles" }).children.join(""),
          "Manage vehicles",
        );
        assert.equal(t.root.findAllByType("form").length, 0);
        // Even a programmatic invocation cannot bypass the disabled UI or create a request.
        await act(async () => button(t, "Add gas").props.onClick());
        assert.equal(t.root.findByType("fieldset").props.disabled, true);
        const kg = t.root.findByProps({ name: "kg" });
        assert.equal(kg.props.max, undefined);
        await submit(t, "5");
        assert.equal(writes.length, 0);
      } finally {
        if (t) await act(async () => t.unmount());
      }
    }
  } finally {
    (globalThis as any).capacityAPI = prior;
  }
});
test("VC03-REFRESH: a modal opened with space becomes safely disabled when a refreshed day is full; closing the day stays available", async () => {
  let t: any,
    run = { ...base, opening_grams: 25000 };
  const old = (globalThis as any).capacityAPI,
    calls: any[] = [];
  (globalThis as any).capacityAPI = async (a: string, d: any) => {
    if (d) calls.push([a, d]);
    return a.startsWith("daily.summary")
      ? { enabled: true, runs: [run] }
      : { drivers: [], vehicles: [] };
  };
  try {
    await act(async () => {
      t = create(React.createElement(Day, props));
    });
    await act(async () => button(t, "Add gas").props.onClick());
    assert.equal(t.root.findByProps({ name: "kg" }).props.max, 5);
    run = { ...base };
    await act(async () => button(t, "Refresh day records").props.onClick());
    assert.equal(t.root.findByType("fieldset").props.disabled, true);
    assert.equal(t.root.findByProps({ name: "kg" }).props.max, undefined);
    assert(contents(t).includes("No remaining vehicle capacity"));
    await submit(t, "5");
    assert.equal(calls.length, 0);
    assert.equal(button(t, "Close delivery day").props.disabled, false);
  } finally {
    if (t) await act(async () => t.unmount());
    (globalThis as any).capacityAPI = old;
  }
});
test("VC03-GRAM: one gram of genuine space accepts0.001kg and rejects a larger amount before reauthentication or mutation", async () => {
  let t: any;
  const old = (globalThis as any).capacityAPI,
    calls: any[] = [];
  (globalThis as any).capacityAPI = async (a: string, d: any) => {
    if (d) {
      calls.push([a, d]);
      return { message: "Synthetic accepted" };
    }
    return a.startsWith("daily.summary")
      ? { enabled: true, runs: [{ ...base, opening_grams: 29999 }] }
      : { drivers: [], vehicles: [] };
  };
  try {
    await act(async () => {
      t = create(React.createElement(Day, props));
    });
    assert.equal(button(t, "Add gas").props.disabled, false);
    await act(async () => button(t, "Add gas").props.onClick());
    assert.equal(t.root.findByProps({ name: "kg" }).props.max, 0.001);
    await submit(t, "0.002");
    assert.equal(calls.length, 0);
    await submit(t, "0.001");
    assert.deepEqual(
      calls.map((c) => c[0]),
      ["daily.add"],
    );
    assert.equal(calls[0][1].kg, 0.001);
    assert(!("password" in calls[0][1]));
  } finally {
    if (t) await act(async () => t.unmount());
    (globalThis as any).capacityAPI = old;
  }
});
test("VC03-CONTROLS: table overflow contains vehicle actions; routine restore defaults active and denied management exposes no mutation form", async () => {
  const old = (globalThis as any).capacityAPI;
  let t: any,
    grant = true;
  const vehicle = {
    id: "11111111-1111-4111-8111-111111111111",
    label: "Synthetic retired van",
    branch_id: "lagos",
    active: false,
    capacity_grams: 30000,
    lpg_suitable: true,
    editToken: "a".repeat(64),
  };
  (globalThis as any).capacityAPI = async () => ({
    canManageVehicles: grant,
    vehicles: [vehicle],
    trips: [],
    branches: [{ id: "lagos", name: "Lagos", active: true }],
  });
  const Form = (p: any) => React.createElement("operationform", p);
  try {
    await act(async () => {
      t = create(
        React.createElement(Fleet, {
          user: props.user,
          initialTab: "vehicles",
          Form,
          TripActions: () => null,
        }),
      );
    });
    const restore = t.root.findAllByProps({role: "menuitem"}).find((n:any)=>n.children.includes("Restore vehicle"));
    assert(restore);
    const row = t.root.findByType("tbody").findByType("tr");
    assert.equal(row.type, "tr");
    assert.equal(row.findAllByType("td")[0].findAllByType("button").length, 1);
    assert.equal(row.findAllByType("td").at(-1).findAllByProps({"aria-haspopup":"menu"}).length,1);
    await act(async () => restore.props.onClick());
    const form = t.root.findByType("operationform");
    assert.equal(form.props.action, "fleet.vehicle.update");
    assert.equal(Boolean(form.props.requireVerification), false);
    assert.equal(
      form.props.fields.find((f: any) => f.name === "active").value,
      true,
    );
    assert.equal(
      form.props.fields.find((f: any) => f.name === "capacityKg").value,
      30,
    );
    assert.equal(
      form.props.fields.find((f: any) => f.name === "editToken").value,
      vehicle.editToken,
    );
    grant = false;
    await act(async () =>
      t.update(
        React.createElement(Fleet, {
          user: { ...props.user, id: "denied" },
          initialTab: "vehicles",
          Form,
          TripActions: () => null,
        }),
      ),
    );
    assert.equal(t.root.findAllByType("operationform").length, 0);
    assert(!t.root.findAllByProps({role:"menuitem"}).some((n:any)=>n.children.includes("Restore vehicle")||n.children.includes("Edit vehicle")));
    assert(button(t, "View vehicle " + vehicle.label));
  } finally {
    if (t) await act(async () => t.unmount());
    (globalThis as any).capacityAPI = old;
  }
});
test("VC03-LIFECYCLE: Admin increases idle capacity without creating stock, next day uses it, in-use changes and overfill fail, and a newly acquired vehicle can be selected", async () => {
  const f = await setup();
  const get = async () =>
    (await f.call("owner", "fleet.summary")).vehicles.find(
      (v: any) => v.id === f.v.id,
    );
  const edit = (v: any, capacity: number) => ({
    vehicleId: v.id,
    editToken: v.editToken,
    label: v.label,
    capacityGrams: capacity,
    lpgSuitable: v.lpg_suitable,
    active: v.active,
  });
  try {
    await f.start();
    let day = await f.summary(),
      v = await get();
    const before = await one(
      f.db,
      "SELECT grams,reserved_grams FROM gas_stock WHERE branch_id='lagos'",
    );
    await assert.rejects(
      () => f.run("owner", "fleet.vehicle.update", edit(v, 300000)),
      (e: any) => e.code === "VEHICLE_IN_USE",
    );
    await f.run("owner", "daily.close", {
      runId: day.id,
      version: Number(day.version),
      kg: 100,
      endOdometer: 11,
    });
    const closed = await one(
      f.db,
      "SELECT * FROM daily_delivery_runs WHERE id=$1",
      [day.id],
    );
    const idleStock = await one(
      f.db,
      "SELECT grams,reserved_grams FROM gas_stock WHERE branch_id='lagos'",
    );
    v = await get();
    await f.run("owner", "fleet.vehicle.update", edit(v, 300000));
    assert.deepEqual(
      await one(
        f.db,
        "SELECT grams,reserved_grams FROM gas_stock WHERE branch_id='lagos'",
      ),
      idleStock,
    );
    assert.deepEqual(
      await one(f.db, "SELECT * FROM daily_delivery_runs WHERE id=$1", [
        day.id,
      ]),
      closed,
    );
    assert.equal(Number((await get()).capacity_grams), 300000);
    await f.run("owner", "daily.start", {
      driverId: f.actors.driver.id,
      vehicleId: f.v.id,
      openingKg: 250,
      startOdometer: 11,
    });
    day = await f.summary();
    assert.equal(Number(day.capacity_grams), 300000);
    await f.run("owner", "daily.add", {
      runId: day.id,
      version: Number(day.version),
      kg: 50,
    });
    day = await f.summary();
    const full = await one(
      f.db,
      "SELECT grams,reserved_grams FROM gas_stock WHERE branch_id='lagos'",
    );
    assert.equal(Number(full!.grams), Number(before!.grams));
    await assert.rejects(
      () =>
        f.run("owner", "daily.add", {
          runId: day.id,
          version: Number(day.version),
          kg: 0.001,
        }),
      /capacity/,
    );
    assert.deepEqual(
      await one(
        f.db,
        "SELECT grams,reserved_grams FROM gas_stock WHERE branch_id='lagos'",
      ),
      full,
    );
    await f.run("owner", "daily.close", {
      runId: day.id,
      version: Number(day.version),
      kg: 300,
      endOdometer: 12,
    });
    const acquired = await f.run("owner", "fleet.vehicle.create", {
      branchId: "lagos",
      label: "Synthetic newly acquired vehicle",
      capacityGrams: 60000,
      lpgSuitable: true,
    });
    await f.run("owner", "daily.start", {
      driverId: f.actors.driver.id,
      vehicleId: acquired.id,
      openingKg: 25,
      startOdometer: 1,
    });
    assert.equal((await f.summary()).vehicle_id, acquired.id);
    assert.equal(Number((await f.summary()).capacity_grams), 60000);
    assert.equal(
      Number((await one(f.db, "SELECT count(*) n FROM orders"))!.n),
      0,
    );
  } finally {
    await f.db.close?.();
  }
});
