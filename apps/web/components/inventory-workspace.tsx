"use client";
import { observeRetainedApi, retainedReadTicket } from "./retained-read-store";
import { useRetainedReadState } from "./retained-read-state";
import { RecordTable } from "./record-table";
import "../app/inventory-compact.css";
import { InventoryActionMenu } from "./inventory-action-menu";
import { VehicleManifestPanel } from "./vehicle-manifest-panel";
import { OperationForm } from "./operations-completion";
import { useEffect, useState, useCallback, useRef } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import Link from "./workspace-link";
import {
  Box,
  Layers,
  Flame,
  ShieldAlert,
  ArrowRightLeft,
  Download,
  Plus,
  History,
  PackagePlus,
  SlidersHorizontal,
  TriangleAlert,
  ArrowDownToLine,
  Search,
  RefreshCw,
  Info,
} from "lucide-react";
import { BusinessCentre } from "./business-centre";
import { Loading, Modal, Notice, money, ProductArt } from "./ui";
import { ActionLoadingIndicator } from "./easygas-loader";
const operationTabs = [
  "receipts",
  "adjustments",
  "returns",
  "transfers",
  "purchases",
];
const tabs = ["stock", "manifests", "history"];
const label = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
function amount(v: any, unit: string) {
  return new Intl.NumberFormat("en-NG", { maximumFractionDigits: 3 }).format(
    Number(v) / (unit === "grams" ? 1000 : 1),
  );
}
function ValueChart({ valuation }: { valuation: any }) {
  const colors = ["var(--eg-chart1)", "var(--eg-chart2)", "var(--eg-chart3)", "var(--eg-chart4)", "var(--eg-chart5)"];
  let end = 0;
  const segments = valuation.categories.map((v: any, i: number) => {
    const start = end;
    end += (100 * Number(v.value)) / Number(valuation.totalKobo);
    return `${colors[i % colors.length]} ${start}% ${end}%`;
  });
  if (!valuation.totalKobo)
    return <p>No positive acquisition value recorded.</p>;
  return (
    <div className="iw-value-chart">
      <div
        className="iw-donut"
        role="img"
        aria-label={`Acquisition value by category, total ${money(valuation.totalKobo)}`}
        style={{ background: `conic-gradient(${segments.join(",")})` }}
      >
        <span>{money(valuation.totalKobo)}</span>
      </div>
      <div>
        {valuation.categories.map((v: any) => (
          <div className="iw-value-row" key={v.name}>
            <span>
              {v.name} · {((100 * v.value) / valuation.totalKobo).toFixed(1)}%
            </span>
            <strong>{money(v.value)}</strong>
          </div>
        ))}
      </div>
    </div>
  );
}
export default function InventoryWorkspace({ user }: { user: any }) {
  const search = useSearchParams(),
    router = useRouter(),
    query = search.toString(),
    current = search.get("tab") ?? "stock",
    tab = tabs.includes(current) ? current : "stock",
    operation = operationTabs.includes(current) ? current : null;
  const actorScope = JSON.stringify([
    user.id,
    user.role,
    user.branchId ?? user.branch_id,
    user.privilege_overrides,
  ]);
  const snapshotScope = actorScope + ":" + (search.get("branchId") ?? "");
  const [dialog, setDialog] = useState<{
    scope: string;
    mode: string;
    key?: string;
  } | null>(null);
  const openDialog = (mode: string, key?: string) =>
    setDialog({ scope: snapshotScope, mode, key });
  const activeDialog = dialog?.scope === snapshotScope ? dialog : null;
  const [snapshot, setSnapshot] = useRetainedReadState<any>("inventory:" + snapshotScope, null),
    [error, setError] = useState(""),
    [loading, setLoading] = useState(true),
    [exporting, setExporting] = useState(false),
    [exportError, setExportError] = useState("");
  const data = snapshot?.scope === snapshotScope ? snapshot.data : null,
    moves = snapshot?.scope === snapshotScope ? snapshot.moves : null;
  const version = useRef(0),
    q = search.get("q") ?? "",
    category = search.get("category") ?? "all",
    status = search.get("status") ?? "all",
    sort = search.get("sort") ?? "name",
    branchId = search.get("branchId") ?? "",
    page = Number(search.get("page") ?? 1);
  const parameters = useCallback(() => {
    const p = new URLSearchParams();
    for (const k of [
      "q",
      "category",
      "status",
      "sort",
      "branchId",
      "page",
      "from",
      "to",
      "kind",
    ]) {
      const v = new URLSearchParams(query).get(k);
      if (v) p.set(k, v);
    }
    return p;
  }, [query]);
  function change(values: Record<string, string>, keepDialog = false) {
    if (!keepDialog) setDialog(null);
    const p = new URLSearchParams(query);
    if (!("page" in values)) p.delete("page");
    for (const [k, v] of Object.entries(values)) {
      if (v) p.set(k, v);
      else p.delete(k);
    }
    router.replace("/admin/inventory" + (p.size ? "?" + p : ""), {
      scroll: false,
    });
  }
  const load = useCallback(
    async (signal?: AbortSignal) => {
      const n = ++version.current, readTicket = retainedReadTicket();
      setLoading(true);
      try {
        const p = parameters();
        p.delete("from");
        p.delete("to");
        p.delete("kind");
        if (tab === "history") p.set("page", "1");
        const response = await fetch("/api/inventory.workspace?" + p, {
            signal,
            cache: "no-store",
          }),
          r = await response.json();
        observeRetainedApi("inventory.workspace", undefined, r, response.status, readTicket);
        if (!response.ok)
          throw Object.assign(new Error(r.error ?? "Inventory unavailable."), {
            status: response.status,
          });
        let history = null;
        if (tab === "history" && r.permissions.history) {
          const m = await fetch("/api/inventory.movements?" + parameters(), {
            signal,
            cache: "no-store",
          });
          history = await m.json();
          observeRetainedApi("inventory.movements", undefined, history, m.status, readTicket);
          if (!m.ok)
            throw Object.assign(new Error(history.error), { status: m.status });
        }
        if (signal?.aborted || n !== version.current) return;
        setSnapshot({ scope: snapshotScope, data: r, moves: history });
        setError("");
      } catch (e: any) {
        if (e.name !== "AbortError" && n === version.current) {
          if ([401, 403].includes(e.status)) {
            setSnapshot(null);
            if (e.status === 401) router.replace("/login");
          }
          setError(e.message);
        }
      } finally {
        if (!signal?.aborted && n === version.current) setLoading(false);
      }
    },
    [parameters, tab, router, snapshotScope],
  );
  useEffect(() => {
    const c = new AbortController();
    let active = false;
    const refresh = async () => {
      if (document.hidden || active) return;
      active = true;
      await load(c.signal);
      active = false;
    };
    const debounce = setTimeout(refresh, 250),
      timer = setInterval(refresh, 30000);
    window.addEventListener("focus", refresh);
    window.addEventListener("easygas:committed", refresh);
    return () => {
      version.current++;
      c.abort();
      clearTimeout(debounce);
      clearInterval(timer);
      window.removeEventListener("focus", refresh);
      window.removeEventListener("easygas:committed", refresh);
    };
  }, [load]);
  async function download() {
    setExporting(true);
    setExportError("");
    try {
      const p = parameters();
      p.delete("page");
      const r = await fetch("/api/inventory.export?" + p, {
          cache: "no-store",
        }),
        v = await r.json();
      if (!r.ok) throw new Error(v.error);
      const url = URL.createObjectURL(
        new Blob([v.csv], { type: "text/csv;charset=utf-8" }),
      );
      const a = document.createElement("a");
      a.href = url;
      a.download = "easygas-inventory.csv";
      a.click();
      URL.revokeObjectURL(url);
    } catch (e: any) {
      setExportError(e.message);
    } finally {
      setExporting(false);
    }
  }
  const s = data?.summary,
    write = data?.permissions.write,
    counts = (family: string) =>
      data?.categories.find((x: any) => x.family === family)?.count ?? 0;
  const cards = [
    [
      "Physical stock",
      s ? amount(s.physical, "units") + " units" : "Unavailable",
      Layers,
      "green",
      s
        ? amount(s.reserved, "units") + " units reserved"
        : "Authorised records only",
    ],
    [
      "Available gas",
      s ? amount(s.gas_available, "grams") + " kg" : "Unavailable",
      Flame,
      "blue",
      "Bulk LPG only",
    ],
    [
      "Held / damaged",
      s ? amount(s.held, "units") + " units" : "Unavailable",
      ShieldAlert,
      "orange",
      s ? amount(s.gas_held, "grams") + " kg held" : "Unsaleable stock",
    ],
    [
      "Reorder alerts",
      s ? String(s.alerts) : "Unavailable",
      TriangleAlert,
      "pink",
      "At/below reorder level",
    ],
    [
      "Eligible stock value",
      data?.valuation.totalKobo == null
        ? "Unavailable"
        : money(data.valuation.totalKobo),
      Box,
      "purple",
      data?.valuation.totalKobo == null
        ? "Needs verified costs"
        : "Acquisition costs only",
    ],
  ];
  function toolbar() {
    return (
      <div className="iw-filters">
        <label>
          Search
          <input
            maxLength={100}
            placeholder="Product, SKU or branch"
            value={q}
            onChange={(e) => change({ q: e.target.value }, true)}
          />
        </label>
        <label>
          Branch
          <select
            value={
              branchId ||
              (user.role === "owner"
                ? ""
                : (user.branchId ?? user.branch_id ?? ""))
            }
            onChange={(e) => change({ branchId: e.target.value }, true)}
          >
            {user.role === "owner" && (
              <option value="">All authorised branches</option>
            )}
            {data?.branches.map((b: any) => (
              <option key={b.id} value={b.id}>
                {b.name}
                {!b.active ? " (inactive)" : ""}
              </option>
            ))}
          </select>
        </label>
        {tab === "stock" && (
          <>
            <label>
              Stock state
              <select
                value={status}
                onChange={(e) => change({ status: e.target.value }, true)}
              >
                {[
                  ["all", "All stock states"],
                  ["healthy", "Healthy"],
                  ["shortage", "At/below reorder threshold"],
                  ["low", "Low stock (positive)"],
                  ["out", "Out of stock"],
                  ["held", "Held / damaged"],
                  ["reserved", "Reserved"],
                ].map(([v, t]) => (
                  <option key={v} value={v}>
                    {t}
                  </option>
                ))}
              </select>
            </label>
            <label>
              Sort
              <select
                value={sort}
                onChange={(e) => change({ sort: e.target.value }, true)}
              >
                <option value="name">Product name</option>
                <option value="available">Available ascending</option>
                <option value="available_desc">Available descending</option>
                <option value="branch">Branch name</option>
              </select>
            </label>
          </>
        )}
        {tab === "history" && (
          <>
            <label>
              From
              <input
                type="date"
                value={search.get("from") ?? ""}
                onChange={(e) => change({ from: e.target.value }, true)}
              />
            </label>
            <label>
              To
              <input
                type="date"
                value={search.get("to") ?? ""}
                onChange={(e) => change({ to: e.target.value }, true)}
              />
            </label>
            <label>
              Movement kind
              <input
                maxLength={80}
                value={search.get("kind") ?? ""}
                onChange={(e) => change({ kind: e.target.value }, true)}
              />
            </label>
          </>
        )}
        <button
          className="button secondary"
          onClick={() =>
            router.replace("/admin/inventory?tab=" + tab, { scroll: false })
          }
        >
          Clear filters
        </button>
      </div>
    );
  }
  function pager(total: number) {
    return (
      <div className="iw-pager">
        <span>
          {total === 0
            ? "No matching records"
            : `Showing ${(page - 1) * 20 + 1}–${Math.min(page * 20, total)} of ${total} records`}
        </span>
        <button
          disabled={page <= 1 || loading}
          onClick={() => change({ page: String(page - 1) })}
          className="button secondary"
        >
          Previous
        </button>
        <span aria-live="polite">Page {page}</span>
        <button
          disabled={page * 20 >= total || loading}
          onClick={() => change({ page: String(page + 1) })}
          className="button secondary"
        >
          Next
        </button>
      </div>
    );
  }
  if (!data) {
    return error && !loading ? (
      <section className="inventory-workspace">
        <h1>Inventory</h1>
        <Notice type="error" message={error} />
        <button className="button secondary" onClick={() => load()}>
          Retry inventory
        </button>
      </section>
    ) : (
      <Loading page label="Loading inventory records" />
    );
  }
  const canManifest = ["owner", "finance", "manager"].includes(user.role);
  const viewTabs = tabs
    .filter((t) => t !== "manifests" || canManifest)
    .filter((t) => t !== "history" || data.permissions.history);
  const selected =
    activeDialog?.mode === "stock"
      ? data.rows.find(
          (r: any) => r.branch_id + ":" + r.sku === activeDialog.key,
        )
      : activeDialog?.mode === "movement"
        ? moves?.rows.find((r: any) => r.id + ":" + r.unit === activeDialog.key)
        : null;
  const workflow = (name: string) =>
    change({ tab: name, page: search.get("page") ?? "" });
  const stockState = (r: any) =>
    Number(r.available) === 0
      ? "Out of stock"
      : r.threshold === null
        ? "Threshold unset"
        : Number(r.available) <= Number(r.threshold)
          ? "Low stock"
          : "Healthy";
  const quantity = (r: any, k: string) =>
    r[k] == null
      ? "Unconfigured"
      : amount(r[k], r.unit) + (r.unit === "grams" ? " kg" : " units");
  const metricMode = ["scope", "gas", "alerts", "alerts", "value"];
  const disabledWrite = loading || !!error || !write;
  return (
    <div className="inventory-workspace inventory-compact">
      <header className="inv-heading">
        <div>
          <h1>Inventory</h1>
          <div className="inv-freshness" role="status">
            {loading ? (
              <ActionLoadingIndicator label="Refreshing inventory records" />
            ) : error ? (
              "Showing saved results · " + error
            ) : (
              <>
                {tab === "manifests" ? (
                  "Vehicle stock · Your authorised trips"
                ) : (
                  <>
                    Updated{" "}
                    {new Date(data.generatedAt).toLocaleTimeString("en-NG", {
                      timeZone: "Africa/Lagos",
                      hour: "2-digit",
                      minute: "2-digit",
                    })}{" "}
                    Lagos · {data.scope}
                  </>
                )}
              </>
            )}
          </div>
        </div>
        {tab !== "manifests" && (
          <div className="inv-heading-actions">
            <button
              type="button"
              className="button secondary inv-icon-button"
              aria-label="Inventory information"
              onClick={() => openDialog("scope")}
            >
              <Info size={18} />
            </button>
            <button
              type="button"
              className="button secondary inv-icon-button"
              disabled={loading}
              aria-label="Refresh inventory records"
              onClick={() => load()}
            >
              <RefreshCw size={17} />
            </button>
            {write && (
              <button
                type="button"
                className="button"
                disabled={disabledWrite}
                onClick={() => workflow("receipts")}
              >
                <Plus size={17} /> Add stock
              </button>
            )}
            <InventoryActionMenu
              label="Inventory actions"
              items={[
                ...(write
                  ? operationTabs
                      .filter((t) => t !== "receipts")
                      .map((t) => ({
                        label: (
                          {
                            adjustments: "Adjust / stocktake",
                            returns: "Review returns",
                            transfers: "Transfer stock",
                            purchases: "Supplier purchases",
                          } as Record<string, string>
                        )[t],
                        disabled: disabledWrite,
                        onSelect: () => workflow(t),
                      }))
                  : []),
                ...(data.permissions.export
                  ? [
                      {
                        label: exporting ? "Exporting…" : "Export stock CSV",
                        disabled: exporting || loading || !!error,
                        onSelect: download,
                      },
                    ]
                  : []),
                {
                  label: "Bulk gas balances",
                  onSelect: () => openDialog("gas"),
                },
                {
                  label: "Stock valuation",
                  onSelect: () => openDialog("value"),
                },
                {
                  label: "Inventory alerts",
                  onSelect: () => openDialog("alerts"),
                },
              ]}
            />
          </div>
        )}
      </header>
      {error && <Notice type="error" message={error} />}
      {exportError && <Notice type="error" message={exportError} />}
      <nav className="inv-view-tabs" aria-label="Inventory views">
        {viewTabs.map((t) => (
          <button
            type="button"
            key={t}
            aria-pressed={tab === t}
            onClick={() => change({ tab: t })}
          >
            {t === "stock"
              ? "Stock"
              : t === "manifests"
                ? "Vehicle manifests"
                : "Movements"}
          </button>
        ))}
      </nav>
      {tab === "manifests" ? (
        canManifest ? (
          <VehicleManifestPanel user={user} Form={OperationForm} compact />
        ) : (
          <Notice
            type="error"
            message="Vehicle manifests are not permitted for this role."
          />
        )
      ) : (
        <>
          {tab === "stock" && (
            <section className="inv-metrics" aria-label="Inventory metrics">
              {cards.map(([name, value, Icon, _color, note]: any, i) => (
                <button
                  type="button"
                  key={name}
                  onClick={() => openDialog(metricMode[i])}
                >
                  <span className="inv-metric-label">
                    <Icon size={15} />
                    {name}
                  </span>
                  <strong>{value}</strong>
                  <small>{note}</small>
                </button>
              ))}
            </section>
          )}
          <section
            className="inv-records"
            aria-label={tab === "stock" ? "Stock records" : "Stock movements"}
            aria-busy={loading}
          >
            {tab === "stock" && (
              <div className="inv-categories" aria-label="Stock categories">
                {[
                  ["all", "All stock"],
                  ["gas", "Gas"],
                  ["cylinders", "Cylinders"],
                  ["accessories", "Accessories"],
                  ["other", "Other / kits"],
                ].map(([v, t]) => (
                  <button
                    type="button"
                    key={v}
                    aria-pressed={category === v}
                    onClick={() => change({ category: v })}
                  >
                    {t}
                    <span>
                      {v === "all"
                        ? data.categories.reduce(
                            (n: number, c: any) => n + c.count,
                            0,
                          )
                        : counts(v)}
                    </span>
                  </button>
                ))}
              </div>
            )}
            <div className="inv-toolbar">
              <label className="inv-search">
                <span className="sr-only">Search inventory</span>
                <Search size={17} aria-hidden="true" />
                <input
                  aria-label="Search inventory"
                  maxLength={100}
                  placeholder="Search product, SKU or branch"
                  value={q}
                  onChange={(e) => change({ q: e.target.value })}
                />
              </label>
              <label>
                <span className="sr-only">Branch</span>
                <select
                  aria-label="Inventory branch"
                  value={
                    branchId ||
                    (user.role === "owner"
                      ? ""
                      : (user.branchId ?? user.branch_id ?? ""))
                  }
                  onChange={(e) => change({ branchId: e.target.value })}
                >
                  {user.role === "owner" && (
                    <option value="">All authorised branches</option>
                  )}
                  {data.branches.map((b: any) => (
                    <option key={b.id} value={b.id}>
                      {b.name}
                      {b.active ? "" : " (inactive)"}
                    </option>
                  ))}
                </select>
              </label>
              {tab === "stock" && (
                <label>
                  <span className="sr-only">Stock state</span>
                  <select
                    value={status}
                    onChange={(e) => change({ status: e.target.value })}
                  >
                    {[
                      ["all", "All stock states"],
                      ["healthy", "Healthy"],
                      ["shortage", "At/below threshold"],
                      ["low", "Low stock"],
                      ["out", "Out of stock"],
                      ["held", "Held / damaged"],
                      ["reserved", "Reserved"],
                    ].map(([v, t]) => (
                      <option key={v} value={v}>
                        {t}
                      </option>
                    ))}
                  </select>
                </label>
              )}
              <button
                type="button"
                className="button secondary"
                onClick={() => openDialog("filters")}
              >
                <SlidersHorizontal size={16} /> Filters
              </button>
            </div>
            {(q ||
              category !== "all" ||
              status !== "all" ||
              sort !== "name" ||
              search.get("from") ||
              search.get("to") ||
              search.get("kind")) && (
              <div className="inv-active-filters">
                <span>Filtered results</span>
                <button
                  type="button"
                  onClick={() =>
                    change({
                      q: "",
                      category: "",
                      status: "",
                      sort: "",
                      from: "",
                      to: "",
                      kind: "",
                    })
                  }
                >
                  Clear filters
                </button>
              </div>
            )}
            {tab === "stock" ? (
              <>
                <div
                  className="inv-table-scroll"
                  role="region"
                  aria-label="Stock table, scroll for more records"
                  tabIndex={0}
                >
                  <RecordTable>
                    <caption className="sr-only">
                      Authoritative branch stock. Gas in kg; physical goods in
                      units.
                    </caption>
                    <thead>
                      <tr>
                        {[
                          "Product / item",
                          "Branch",
                          "On hand",
                          "Reserved",
                          "Available",
                          "Status",
                          "Actions",
                        ].map((h) => (
                          <th key={h} scope="col">
                            {h}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {data.rows.map((r: any) => {
                        const state = stockState(r);
                        return (
                          <tr key={r.branch_id + ":" + r.sku}>
                            <td>
                              <div className="iw-product">
                                <ProductArt product={r} />
                                <div>
                                  <button
                                    type="button"
                                    data-record-open="true" className="inv-record-link"
                                    onClick={() =>
                                      openDialog(
                                        "stock",
                                        r.branch_id + ":" + r.sku,
                                      )
                                    }
                                  >
                                    {r.name}
                                  </button>
                                  <small>{r.sku}</small>
                                </div>
                              </div>
                            </td>
                            <td>
                              <span className="inv-branch" title={r.branch}>
                                {r.branch}
                              </span>
                            </td>
                            {["on_hand", "reserved", "available"].map((k) => (
                              <td
                                className={
                                  k === "available" ? "inv-available" : ""
                                }
                                key={k}
                              >
                                {quantity(r, k)}
                              </td>
                            ))}
                            <td>
                              <span
                                className={
                                  "iw-state " +
                                  (state === "Healthy"
                                    ? "healthy"
                                    : state === "Out of stock"
                                      ? "out"
                                      : "warning")
                                }
                              >
                                {state}
                              </span>
                            </td>
                            <td>
                              <InventoryActionMenu
                                label={
                                  "Stock actions for " +
                                  r.name +
                                  " · " +
                                  r.branch
                                }
                                items={[
                                  {
                                    label: "View stock details",
                                    onSelect: () =>
                                      openDialog(
                                        "stock",
                                        r.branch_id + ":" + r.sku,
                                      ),
                                  },
                                  ...(data.permissions.history
                                    ? [
                                        {
                                          label: "Movement history",
                                          onSelect: () =>
                                            change({
                                              tab: "history",
                                              q: r.sku,
                                              branchId: r.branch_id,
                                            }),
                                        },
                                      ]
                                    : []),
                                  ...(r.asset === "cylinder" &&
                                  data.permissions.cylinders
                                    ? [
                                        {
                                          label: "Serials and custody",
                                          onSelect: () =>
                                            router.push("/admin/cylinders"),
                                        },
                                      ]
                                    : []),
                                  ...(r.asset !== "gas" &&
                                  data.permissions.products
                                    ? [
                                        {
                                          label: "Product catalogue",
                                          onSelect: () =>
                                            router.push("/admin/products"),
                                        },
                                      ]
                                    : []),
                                ]}
                              />
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </RecordTable>
                </div>
                {!data.rows.length && (
                  <div className="inv-empty">
                    <Box size={27} />
                    <h2>No matching stock</h2>
                    <p>Try another search or adjust your filters.</p>
                  </div>
                )}
                {pager(data.total)}
              </>
            ) : !data.permissions.history ? (
              <Notice message="Movement history is not permitted for this role." />
            ) : (
              <>
                <div
                  className="inv-table-scroll"
                  role="region"
                  aria-label="Movement table, scroll for more records"
                  tabIndex={0}
                >
                  <RecordTable>
                    <thead>
                      <tr>
                        {[
                          "Time (Lagos)",
                          "Item / SKU",
                          "Branch",
                          "Movement",
                          "Quantity",
                          "Details",
                        ].map((h) => (
                          <th key={h} scope="col">
                            {h}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {moves?.rows.map((r: any) => (
                        <tr key={r.id + ":" + r.unit}>
                          <td>
                            {new Date(r.created_at).toLocaleString("en-NG", {
                              timeZone: "Africa/Lagos",
                            })}
                          </td>
                          <td>
                            <button
                              type="button"
                              data-record-open="true" className="inv-record-link"
                              onClick={() =>
                                openDialog("movement", r.id + ":" + r.unit)
                              }
                            >
                              {r.name}
                            </button>
                            <small>{r.sku}</small>
                          </td>
                          <td>
                            <span className="inv-branch" title={r.branch_id}>
                              {r.branch_id}
                            </span>
                          </td>
                          <td>{r.kind}</td>
                          <td>
                            {amount(r.quantity, r.unit)}{" "}
                            {r.unit === "grams" ? "kg" : r.unit}
                          </td>
                          <td>
                            <button
                              type="button"
                              data-record-open="true" className="inv-record-link"
                              aria-label={"View movement " + r.reference}
                              onClick={() =>
                                openDialog("movement", r.id + ":" + r.unit)
                              }
                            >
                              View details
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </RecordTable>
                </div>
                {moves && !moves.rows.length && (
                  <div className="inv-empty">
                    <History size={27} />
                    <h2>No matching movements</h2>
                    <p>No committed movements match these filters.</p>
                  </div>
                )}
                {pager(moves?.total ?? 0)}
              </>
            )}
          </section>
        </>
      )}
      {activeDialog && (
        <Modal
          title={
            activeDialog.mode === "stock"
              ? "Stock details"
              : activeDialog.mode === "movement"
                ? "Movement details"
                : activeDialog.mode === "gas"
                  ? "Bulk gas balances"
                  : activeDialog.mode === "value"
                    ? "Stock valuation"
                    : activeDialog.mode === "alerts"
                      ? "Inventory alerts"
                      : activeDialog.mode === "filters"
                        ? "Inventory filters"
                        : "About inventory"
          }
          className="inv-detail-dialog"
          onClose={() => setDialog(null)}
        >
          {["stock", "movement"].includes(activeDialog.mode) ? (
            selected ? (
              <>
                <header className="inv-detail-heading">
                  <h3>{selected.name}</h3>
                  <p>
                    {selected.sku} · {selected.branch ?? selected.branch_id}
                  </p>
                </header>
                {activeDialog.mode === "stock" ? (
                  <>
                    <dl className="inv-detail-grid">
                      {[
                        "on_hand",
                        "reserved",
                        "available",
                        "held",
                        "threshold",
                      ].map((k) => (
                        <div key={k}>
                          <dt>
                            {{
                              on_hand: "On hand",
                              reserved: "Reserved",
                              available: "Available",
                              held: "Held / damaged",
                              threshold: "Reorder level",
                            }[k as "on_hand"] ?? k}
                          </dt>
                          <dd>{quantity(selected, k)}</dd>
                        </div>
                      ))}
                      <div>
                        <dt>Category</dt>
                        <dd>{selected.category}</dd>
                      </div>
                      <div>
                        <dt>Status</dt>
                        <dd>{stockState(selected)}</dd>
                      </div>
                    </dl>
                    <p className="inv-note">
                      On hand includes held goods. Available stock already
                      excludes quarantined stock. Cylinder quantities do not
                      certify serial eligibility.
                    </p>
                    {data.permissions.history && (
                      <button
                        className="button secondary"
                        onClick={() =>
                          change({
                            tab: "history",
                            q: selected.sku,
                            branchId: selected.branch_id,
                          })
                        }
                      >
                        <History size={16} /> View movement history
                      </button>
                    )}
                  </>
                ) : (
                  <dl className="inv-detail-grid">
                    {[
                      "created_at",
                      "kind",
                      "quantity",
                      "unit",
                      "reference",
                      "actor",
                      "reason",
                    ].map((k) => (
                      <div key={k}>
                        <dt>
                          {k === "created_at" ? "Time (Lagos)" : label(k)}
                        </dt>
                        <dd>
                          {k === "created_at"
                            ? new Date(selected[k]).toLocaleString("en-NG", {
                                timeZone: "Africa/Lagos",
                              })
                            : (selected[k] ?? "Unavailable")}
                        </dd>
                      </div>
                    ))}
                  </dl>
                )}
              </>
            ) : (
              <p>
                This record is no longer in the current results. Close and
                refresh before continuing.
              </p>
            )
          ) : activeDialog.mode === "filters" ? (
            <div className="inv-filter-dialog">{toolbar()}</div>
          ) : activeDialog.mode === "gas" ? (
            <>
              <p>Current selected branch scope · kilograms.</p>
              <div className="table-scroll">
                <RecordTable>
                  <thead>
                    <tr>
                      {[
                        "Branch",
                        "On hand (kg)",
                        "Reserved (kg)",
                        "Held (kg)",
                        "Available (kg)",
                        "Threshold (kg)",
                      ].map((h) => (
                        <th key={h}>{h}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {data.gas.map((r: any) => (
                      <tr key={r.branch_id}>
                        <td>{r.branch}</td>
                        {[
                          "on_hand",
                          "reserved",
                          "held",
                          "available",
                          "threshold",
                        ].map((k) => (
                          <td key={k}>
                            {r[k] == null
                              ? "Unconfigured"
                              : amount(r[k], "grams")}
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </RecordTable>
              </div>
            </>
          ) : activeDialog.mode === "value" ? (
            <>
              <strong className="inv-value-total">
                {data.valuation.totalKobo == null
                  ? "Unavailable"
                  : money(data.valuation.totalKobo)}
              </strong>
              <p>
                {data.valuation.reason ??
                  "Acquisition-cost verification required."}
              </p>
              {data.valuation.totalKobo != null && (
                <ValueChart valuation={data.valuation} />
              )}
              <Link href="/admin/reports">
                Review valuation and reconciliation →
              </Link>
            </>
          ) : activeDialog.mode === "alerts" ? (
            <div className="inv-alerts">
              <p>
                Alerts follow the selected branch scope. Sidebar counters may
                include a wider authorised scope.
              </p>
              <button
                className="button secondary"
                onClick={() =>
                  change({
                    tab: "stock",
                    status: "shortage",
                    category: "all",
                    q: "",
                  })
                }
              >
                {s.alerts} stock records at/below threshold →
              </button>
              <button
                className="button secondary"
                onClick={() =>
                  change({
                    tab: "stock",
                    status: "out",
                    category: "all",
                    q: "",
                  })
                }
              >
                {s.out} records out of stock →
              </button>
              <button
                className="button secondary"
                onClick={() =>
                  change({
                    tab: "stock",
                    status: "held",
                    category: "all",
                    q: "",
                  })
                }
              >
                {amount(s.held, "units")} held physical units ·{" "}
                {amount(s.gas_held, "grams")} kg gas held →
              </button>
              {data.permissions.approvals && (
                <Link href="/admin/approvals">
                  {data.pending} pending inventory approvals →
                </Link>
              )}
            </div>
          ) : (
            <div className="inv-about">
              <p>
                Stock summaries cover the selected branch, before table filters.
                Physical goods use units; bulk LPG uses kilograms.
              </p>
              <p>
                Vehicle stock remains part of branch stock and is shown
                separately under Vehicle manifests. Custody, independent receipt
                and serial checks remain required.
              </p>
              <p>
                Acquisition value is unavailable when cost evidence or approved
                policy is incomplete. Unavailable does not mean zero.
              </p>
              {data.permissions.services && (
                <Link href="/admin/bookings">
                  Record service material usage in the original job →
                </Link>
              )}
            </div>
          )}
        </Modal>
      )}
      {operation && (
        <Modal
          title={
            (
              {
                receipts: "Add stock",
                adjustments: "Adjustments & stocktake",
                returns: "Stock returns",
                transfers: "Transfer stock",
                purchases: "Supplier purchases",
              } as Record<string, string>
            )[operation]
          }
          className="inv-operation-dialog"
          onClose={() => workflow("stock")}
        >
          {write ? (
            <BusinessCentre
              key={actorScope + ":" + operation + ":" + branchId}
              mode="inventory"
              user={user}
              inventoryTab={operation}
              inventoryBranch={branchId || undefined}
              inventoryDialog
            />
          ) : (
            <Notice
              type="error"
              message="Stock changes are not permitted for this role."
            />
          )}
        </Modal>
      )}
    </div>
  );
}
