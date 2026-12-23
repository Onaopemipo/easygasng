"use client";
import { dashboardDay, dashboardPeriod } from "./admin-overview-period";
import { useRetainedReadState } from "./retained-read-state";
import { RecordTable } from "./record-table";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { AuroraChart } from "./aurora-chart";
import Link from "./workspace-link";
import { RelatedOrderButton, RelatedCustomerButton } from "./related-record-details";
import {
  ShoppingCart,
  Wrench,
  UsersRound,
  Cylinder,
  Coins,
  ClipboardCheck,
  TriangleAlert,
  Truck,
  HardHat,
  CalendarDays,
  Plus,
  Monitor,
  UserPlus,
  PackagePlus,
  ChartNoAxesCombined,
  ArrowUpRight,
  RefreshCw,
} from "lucide-react";
import { api, money, Notice, Loading } from "./ui";
import { readOverviewSnapshot, type OverviewSnapshot } from "./admin-overview-snapshot";
const labels = (s: string) =>
  s.replaceAll("_", " ").replace(/^./, (v) => v.toUpperCase());
const colours = [
  "var(--eg-chart1)",
  "var(--eg-chart2)",
  "var(--eg-chart3)",
  "var(--eg-chart4)",
  "var(--eg-chart5)",
  "var(--eg-chart6)",
  "var(--eg-chart7)",
  "var(--eg-chart8)",
];
function Trend({ rows, from, to }: { rows: any[]; from: string; to: string }) {
  const points: { date: string; count: number }[] = [];
  for (
    let day = new Date(from + "T00:00:00Z");
    day <= new Date(to + "T00:00:00Z");
    day.setUTCDate(day.getUTCDate() + 1)
  ) {
    const date = day.toISOString().slice(0, 10);
    points.push({
      date,
      count: Number(rows.find((r) => r.date === date)?.count ?? 0),
    });
  }
  const max = Math.max(1, ...points.map((p) => p.count)),
    line = points
      .map(
        (p, i) =>
          `${i ? "L" : "M"}${25 + (i * 550) / Math.max(1, points.length - 1)},${175 - (p.count / max) * 145}`,
      )
      .join(" ");
  const seriesKey = JSON.stringify(points);
  const option = useMemo(() => ({
    tooltip: { trigger: "axis" },
    grid: { left: 36, right: 16, top: 24, bottom: 32 },
    xAxis: { type: "category", boundaryGap: false, data: points.map(p => p.date.slice(5)),
      axisLine: { show: false }, axisTick: { show: false }, axisLabel: { color: "var(--eg-chart-text)" } },
    yAxis: { type: "value", minInterval: 1, axisLabel: { color: "var(--eg-chart-text)" },
      splitLine: { lineStyle: { color: "var(--eg-chart-grid)", opacity: .25, type: "dashed" } } },
    series: [{ name: "Orders", type: "line", data: points.map(p => p.count), smooth: true,
      showSymbol: false, lineStyle: { width: 3, color: "var(--eg-chart1)" },
      areaStyle: { color: "var(--eg-chart1)", opacity: .08 } }],
  }), [seriesKey]);
  return (
    <>
      <AuroraChart option={option} label={`Orders created per Lagos day, ${from} to ${to}`}>
      <svg
        role="img"
        aria-label={`Orders created per Lagos day, ${from} to ${to}`}
        viewBox="0 0 600 205"
      >
        <defs>
          <linearGradient id="admin-trend-fill" x1="0" x2="0" y1="0" y2="1">
            <stop offset="0%" stopColor={"var(--eg-chart1)"} stopOpacity=".16" />
            <stop offset="100%" stopColor={"var(--eg-chart1)"} stopOpacity="0" />
          </linearGradient>
        </defs>
        {[30, 78, 126, 175].map((y) => (
          <line
            key={y}
            x1="25"
            x2="575"
            y1={y}
            y2={y}
            stroke="currentColor"
            opacity=".12"
          />
        ))}
        <path d={line + " L575,175 L25,175 Z"} fill="url(#admin-trend-fill)" />
        <path d={line} fill="none" stroke={"var(--eg-chart1)"} strokeWidth="3" />
        <text x="25" y="200" fill="currentColor" fontSize="15">
          {from.slice(5)}
        </text>
        <text x="510" y="200" fill="currentColor" fontSize="15">
          {to.slice(5)}
        </text>
      </svg>
      </AuroraChart>
      <details>
        <summary>Daily order counts</summary>
        <div className="admin-chart-text">
          {points.map((p) => (
            <span key={p.date}>
              {p.date}: {p.count}
            </span>
          ))}
        </div>
      </details>
    </>
  );
}
export default function AdminOverview({ user, initialToday = dashboardDay() }: { user: any; initialToday?: string }) {
  const [today, setToday] = useState(initialToday);
  useEffect(() => {
    const update = () => setToday(dashboardDay());
    update();
    const timer = setInterval(update, 30000);
    window.addEventListener("focus", update);
    return () => {
      clearInterval(timer);
      window.removeEventListener("focus", update);
    };
  }, []);
  const requestVersion = useRef(0);
  const automaticReadBlocked = useRef(false);
  const [branchId, setBranchId] = useState("");
  const [range, setRange] = useState("month"),
    [page, setPage] = useState(1),
    [snapshot, setSnapshot] = useRetainedReadState<(OverviewSnapshot & { identity: string; query: string }) | null>("overview:" + JSON.stringify([range, page, branchId]), null),
    [error, setError] = useState(""),
    [loading, setLoading] = useState(true),
    [last, setLast] = useState("");
  const identity = JSON.stringify([user.id, user.role, user.branchId ?? null]);
  const data = snapshot?.identity === identity ? snapshot.data : null;
  const dates = dashboardPeriod(range, today);
  const ownerQuery = new URLSearchParams({ ...dates, ...(branchId ? { branchId } : {}) }).toString();
  const scopeMatches = data && snapshot?.query === ownerQuery &&
    (user.role !== "owner" || (data.scope.branchId ?? "") === branchId) &&
    data.scope.from === dates.from && data.scope.to === dates.to;
  const ownerFinance = scopeMatches ? snapshot?.finance : null;
  const ownerPending = scopeMatches ? snapshot?.pendingApprovals : null;
  const snapshotRef = useRef(snapshot);
  snapshotRef.current = snapshot;
  const refresh = useCallback(
    async (signal?: AbortSignal) => {
      const version = ++requestVersion.current;
      automaticReadBlocked.current = false;
      setLoading(true);
      try {
        const previous = snapshotRef.current;
        const result = await readOverviewSnapshot(
          action => api(action, undefined, { signal }),
          {
            role: user.role,
            query: ownerQuery,
            dashboardQuery: new URLSearchParams({ ...dashboardPeriod(range, today), ...(branchId ? { branchId } : {}), page: String(page) }).toString(),
            previous: previous?.identity === identity && previous.query === ownerQuery ? previous : undefined,
          },
        );
        if (signal?.aborted || version !== requestVersion.current) return;
        // Commit all authorised metrics together; later refreshes keep this snapshot visible.
        setSnapshot({ ...result, identity, query: ownerQuery });
        setLast(result.data.generatedAt);
        automaticReadBlocked.current = result.relatedErrors.length > 0;
        setError("");
      } catch (e: any) {
        if (e.name !== "AbortError" && version === requestVersion.current) {
          automaticReadBlocked.current = true;
          if ([401, 403].includes(e.status)) setSnapshot(null);
          setError(e.message ?? "Dashboard unavailable.");
        }
      } finally {
        if (!signal?.aborted && version === requestVersion.current)
          setLoading(false);
      }
    },
    [range, page, branchId, identity, ownerQuery, user.role],
  );
  useEffect(() => {
    const controller = new AbortController();
    automaticReadBlocked.current = false;
    let active = false;
    const load = async () => {
      if (active || document.hidden || automaticReadBlocked.current) return;
      active = true;
      await refresh(controller.signal);
      active = false;
    };
    void load();
    const timer = setInterval(load, 30000);
    window.addEventListener("easygas:committed", load);
    window.addEventListener("focus", load);
    document.addEventListener("visibilitychange", load);
    return () => {
      requestVersion.current++;
      controller.abort();
      clearInterval(timer);
      window.removeEventListener("easygas:committed", load);
      window.removeEventListener("focus", load);
      document.removeEventListener("visibilitychange", load);
    };
  }, [refresh]);
  const allowed = (id: string) => data?.allowed.includes(id),
    cards = [
      [
        "Orders",
        data?.orders?.count,
        ShoppingCart,
        "orders",
        "green",
        "Created in selected period",
      ],
      [
        "Service bookings",
        data?.services,
        Wrench,
        "bookings",
        "orange",
        "Created in selected period",
      ],
      [
        "Active customers",
        data?.customers,
        UsersRound,
        "customers",
        "blue",
        "Distinct customers with non-cancelled orders",
      ],
      [
        "Eligible cylinders",
        data?.cylinders,
        Cylinder,
        "cylinders",
        "purple",
        "Current unallocated company stock; inspection due date checked",
      ],
      [
        "Verified net receipts",
        data?.revenue,
        Coins,
        "finance",
        "teal",
        "Completed order/service receipts and verified POS, net of approved refunds",
      ],
      [
        "Open incidents",
        data?.incidents,
        TriangleAlert,
        "incidents",
        "pink",
        "Current open or acknowledged incidents",
      ],
    ] as const;
  const visibleCards = cards.filter(([, , , route]) => allowed(route));
  const workspaceCards = visibleCards.filter(
    ([, , , route]) => user.role !== "owner" || route !== "finance",
  );
  const operationMetrics = [
    ["Active deliveries", data?.operations?.deliveries, Truck, "deliveries"],
    ["Appointments in period", data?.operations?.appointments, CalendarDays, "bookings"],
    ["Technicians on authorised work", data?.operations?.technicians, HardHat, "bookings"],
    ["Drivers on delivery", data?.operations?.drivers, Truck, "deliveries"],
    ["Open incidents", data?.incidents, TriangleAlert, "incidents"],
    ...(user.role === "owner" ? [
      ["Orders in period", data?.orders?.count, ShoppingCart, "orders"],
      ["Stock exceptions", ownerFinance?.alerts?.filter((item: any) => ["low_stock", "low_gas"].includes(item.kind)).length, PackagePlus, "inventory"],
      ["Active stock holds", ownerFinance?.holds?.length, PackagePlus, "inventory"],
    ] as const : []),
  ] as const;
  const visibleOperations = operationMetrics.filter(([, , , route]) => allowed(route));
  const actions = [
    ["Delivery Operations", "deliveries", Truck, ["owner"]],
    ["Review Approvals", "approvals", ClipboardCheck, ["owner"]],
    ["Financial Summary", "finance", Coins, ["owner"]],
    ["New Order", "orders", ShoppingCart, ["owner", "manager"]],
    ["Retail POS", "pos", Monitor, ["owner", "manager"]],
    [
      "Service Bookings",
      "bookings",
      CalendarDays,
      ["owner", "manager"],
    ],
    ["Review Quotations", "quotations", Wrench, ["owner", "manager"]],
    ["Add Customer", "customers", UserPlus, ["owner", "manager"]],
    ["Receive Stock", "inventory", PackagePlus, ["owner", "finance"]],
    [
      "Review Incidents",
      "incidents",
      TriangleAlert,
      ["owner", "manager"],
    ],
    [
      "View Reports",
      "reports",
      ChartNoAxesCombined,
      ["owner", "manager", "finance"],
    ],
  ] as const;
  let offset = 0;
  return (
    <div className="admin-command">
      <section className="ac-welcome">
        <div>
          <p className="ac-eyebrow">YOUR EASYGAS OPERATIONS</p>
          <h1>{user.role === "owner" ? "Business Overview" : user.role === "manager" ? "Branch Dashboard" : `Hello, ${user.name?.split(" ")[0] ?? "there"}`}</h1>
          <p>Here’s what’s happening across your authorised workspace.</p>
        </div>
      </section>
      <div className="ac-toolbar">
        <div className="ac-toolbar-filters" role="group" aria-label="Dashboard filters">
          <time className="ac-toolbar-date" dateTime={dates.to}>
            <CalendarDays size={18} aria-hidden="true" />
            {new Intl.DateTimeFormat("en-NG", {
              dateStyle: "medium",
              timeZone: "Africa/Lagos",
            }).format(new Date(dates.to + "T12:00:00Z"))}
          </time>
          <select
            aria-label="Dashboard period"
            value={range}
            onChange={(e) => {
              setRange(e.target.value);
              setPage(1);
            }}
          >
            <option value="month">This Month</option>
            <option value="7">Last 7 Days</option>
            <option value="30">Last 30 Days</option>
          </select>
          {user.role === "owner" && (
            <select
              aria-label="Dashboard branch"
              value={branchId}
              onChange={(e) => {
                setBranchId(e.target.value);
                setPage(1);
              }}
            >
              <option value="">All authorised branches</option>
              {data?.branches?.map((b: any) => (
                <option key={b.id} value={b.id}>
                  {b.name}
                </option>
              ))}
            </select>
          )}
        </div>
        <p className="ac-toolbar-scope">
          {scopeMatches ? data.scope.label : "Authorised scope"} · {dates.from} – {dates.to}{" "}
          · Africa/Lagos
        </p>
        <div className="ac-toolbar-refresh">
          <button
            className="button secondary"
            onClick={() => refresh()}
            disabled={loading}
          >
            <RefreshCw size={16} aria-hidden="true" />
            Refresh
          </button>
          {loading ? (
            <span role="status">{scopeMatches ? "Refreshing…" : "Loading…"}</span>
          ) : (
            <span role="status">
              {error
                ? "Stale / unavailable"
                : last
                  ? "Updated " + new Date(last).toLocaleTimeString("en-NG", {
                    timeZone: "Africa/Lagos",
                  })
                  : "Connecting…"}
            </span>
          )}
        </div>
      </div>
      {error && <Notice type="error" message={error} />}{" "}
      {!scopeMatches ? (
        error && !loading ? <p>No dashboard snapshot available. Retry refresh.</p> :
          <Loading page label="Loading dashboard and financial figures" />
      ) : (
        <>
          {!!snapshot?.relatedErrors.length && <Notice type="error" message={snapshot.staleFinance
            ? "Financial figures could not refresh. Last verified figures for this scope are shown. Select Refresh to try again."
            : "Some financial or approval figures could not load. Select Refresh to try again. Unavailable figures are not zero."} />}
          {user.role === "owner" && allowed("finance") && (
            <section className="ac-financial-kpis" aria-label="Business financial indicators">
              {[
                { label: "Verified net receipts", value: data.revenue, featured: true },
                { label: "Verified completed revenue", value: ownerFinance?.finance?.verifiedCompletedRevenueKobo },
                { label: "Recorded expenses", value: ownerFinance?.finance?.recordedExpensesKobo },
                { label: "Net profit", value: ownerFinance?.finance?.netProfitKobo },
              ].map(({ label, value, featured }) => (
                <Link
                  href={"/admin/finance?" + ownerQuery}
                  className={featured ? "ac-financial-kpi ac-owner-receipts" : "ac-financial-kpi"}
                  key={label}
                >
                  <span className="ac-metric-label">{label}</span>
                  <strong className="ac-metric-value">
                    {value == null ? "Unavailable" : money(value)}
                  </strong>
                  <small className="ac-metric-note">{label === "Net profit" && ownerFinance && value == null ? "Cost evidence incomplete · not zero profit" : "Selected period"}</small>
                </Link>
              ))}
            </section>
          )}
          {user.role === "owner" && <section className="ac-panel owner-priorities">
            <h2>Priorities</h2>
            <div className="owner-priority-links">
              {allowed("approvals") && <Link href={branchId ? "/admin/approvals?" + new URLSearchParams({ branchId }) : "/admin/approvals"}>{ownerPending == null ? "Review approvals" : ownerPending + " requests awaiting review"}</Link>}
              {allowed("inventory") && <Link href="/admin/inventory">Active stock holds · {ownerFinance?.holds?.length ?? "Unavailable"}</Link>}
              {allowed("incidents") && <Link href="/admin/incidents">Open incidents · {data.incidents ?? "Unavailable"}</Link>}
              {allowed("deliveries") && <a href="#owner-operations-summary">Operations Summary ↓</a>}
            </div>
          </section>}
          {workspaceCards.length > 0 && (
            <section className="ac-kpis" aria-label="Workspace metrics">
              {workspaceCards.map(([label, value, Icon, route, colour, note]) => (
                <Link
                  className={"ac-kpi " + colour}
                  key={label}
                  href={"/admin/" + route}
                  title={note}
                >
                  <span className="ac-kpi-icon">
                    <Icon size={29} aria-hidden="true" />
                  </span>
                  <div>
                    <span className="ac-metric-label">{label}</span>
                    <strong className={value == null
                      ? "ac-metric-value ac-metric-status"
                      : "ac-metric-value"}>
                      {value == null
                        ? "Couldn’t load"
                        : route === "finance"
                          ? money(value)
                          : Number(value).toLocaleString("en-NG")}
                    </strong>
                    <small className="ac-metric-note">
                      {["cylinders", "incidents"].includes(route)
                        ? "Current snapshot"
                        : "Selected period"}
                    </small>
                  </div>
                </Link>
              ))}
            </section>
          )}
          {visibleCards.length > 0 && (
            <details className="ac-definitions">
              <summary>Metric definitions and scope</summary>
              <dl>
                {visibleCards.map(([label, , , , , note]) => (
                  <div key={label}>
                    <dt>{label}</dt>
                    <dd>{note}</dd>
                  </div>
                ))}
              </dl>
              <p>
                Previous-period comparisons are unavailable. Values use authorised
                canonical records; receipts are not profit or a settlement
                statement.
              </p>
            </details>
          )}
          {!!Object.keys(data.errors).length && (
            <Notice
              type="error"
              message="Some dashboard data couldn’t load. Select Refresh to try again."
            />
          )}
          <div className="ac-top-grid">
            <section className="ac-panel">
              <h2>
                Order Trend <span>Created in period</span>
              </h2>
              {data.trend === null ? (
                <p>Unavailable for this snapshot.</p>
              ) : !data.trend.some((r: any) => Number(r.count) > 0) ? (
                <div className="ac-empty">
                  No orders recorded in this period.
                </div>
              ) : (
                <Trend rows={data.trend} from={dates.from} to={dates.to} />
              )}
            </section>
            <section className="ac-panel">
              <h2>Order Status</h2>
              {!data.orders ? (
                <p>Unavailable.</p>
              ) : !data.orders.count ? (
                <div className="ac-empty">No orders to break down.</div>
              ) : (
                <div className="ac-status-chart">
                  <svg
                    viewBox="0 0 140 140"
                    role="img"
                    aria-label={`${data.orders.count} orders by current status`}
                  >
                    <circle
                      cx="70"
                      cy="70"
                      r="51"
                      fill="none"
                      stroke="var(--border)"
                      strokeWidth="18"
                    />
                    {data.orders.statuses.map((s: any, i: number) => {
                      const percent = (s.count / data.orders.count) * 100,
                        previous = offset;
                      offset += percent;
                      return (
                        <circle
                          key={s.status}
                          cx="70"
                          cy="70"
                          r="51"
                          fill="none"
                          stroke={colours[i % colours.length]}
                          strokeWidth="18"
                          pathLength="100"
                          strokeDasharray={`${percent} ${100 - percent}`}
                          strokeDashoffset={-previous}
                          transform="rotate(-90 70 70)"
                        />
                      );
                    })}
                    <text
                      x="70"
                      y="69"
                      textAnchor="middle"
                      fill="currentColor"
                      fontSize="19"
                      fontWeight="800"
                    >
                      {data.orders.count}
                    </text>
                    <text
                      x="70"
                      y="87"
                      textAnchor="middle"
                      fill="currentColor"
                      fontSize="15"
                    >
                      Orders
                    </text>
                  </svg>
                  <ul>
                    {data.orders.statuses.map((s: any, i: number) => (
                      <li key={s.status}>
                        <span
                          style={{ background: colours[i % colours.length] }}
                        />
                        <span>{labels(s.status)}</span>
                        <strong>
                          {s.count} ·{" "}
                          {Math.round((s.count / data.orders.count) * 100)}%
                        </strong>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </section>
            {visibleOperations.length > 0 && (
              <section className="ac-panel" id="owner-operations-summary">
                <h2>{user.role === "owner" ? "Operations Summary" : "Operations Overview"}</h2>
                <dl className="ac-operations">
                  {visibleOperations.map(([label, value, Icon, route]) => (
                    <div key={label}>
                      <dt>
                        <Icon size={20} aria-hidden="true" />
                        <Link href={"/admin/" + route}>{label}</Link>
                      </dt>
                      <dd>
                        {value ?? "Couldn’t load"}
                      </dd>
                    </div>
                  ))}
                </dl>
                <p className="ac-note">
                  Order and appointment counts follow the selected period.
                  Other metrics show the current snapshot.
                </p>
              </section>
            )}
          </div>
          <div className="ac-lower-grid">
            <section className="ac-panel">
              <div className="ac-panel-heading">
                <h2>Recent Orders</h2>
                {allowed("orders") && (
                  <Link href="/admin/orders">
                    View All <ArrowUpRight size={16} />
                  </Link>
                )}
              </div>
              {data.recent?.rows.length ? (
                <>
                  <div className="ac-table-scroll">
                    <RecordTable detailTitle="Order details">
                      <thead>
                        <tr>
                          <th>Order ID</th>
                          <th>Customer</th>
                          <th>Items</th>
                          <th>Amount</th>
                          <th>Status</th>
                          <th>Assigned to</th>
                        </tr>
                      </thead>
                      <tbody>
                        {data.recent.rows.map((o: any) => (
                          <tr key={o.id}>
                            <td>
                              <RelatedOrderButton id={o.id}>
                                {o.reference}
                              </RelatedOrderButton>
                            </td>
                            <td><RelatedCustomerButton orderId={o.id}>{o.customer}</RelatedCustomerButton></td>
                            <td>{o.items}</td>
                            <td>{money(o.total_kobo)}</td>
                            <td>
                              <span className={"ac-badge " + o.status}>
                                {labels(o.status)}
                              </span>
                            </td>
                            <td>{o.driver ?? "Unassigned"}</td>
                          </tr>
                        ))}
                      </tbody>
                    </RecordTable>
                  </div>
                  <div className="ac-pagination">
                    <button
                      disabled={page === 1 || loading}
                      onClick={() => setPage((p) => p - 1)}
                    >
                      Previous
                    </button>
                    <span>Page {page}</span>
                    <button
                      disabled={!data.recent.hasMore || loading}
                      onClick={() => setPage((p) => p + 1)}
                    >
                      Next
                    </button>
                  </div>
                </>
              ) : (
                <div className="ac-empty">
                  {data.recent === null
                    ? "Recent orders unavailable."
                    : "No orders in the selected period."}
                </div>
              )}
            </section>
            <section className="ac-panel">
              <h2>Quick Actions</h2>
              <div className="ac-actions">
                {actions
                  .filter(
                    ([, route, , roles]) =>
                      allowed(route) &&
                      (roles as readonly string[]).includes(user.role),
                  )
                  .map(([label, route, Icon]) => (
                    <Link href={"/admin/" + route} key={label}>
                      <Icon size={25} />
                      <span>{label}</span>
                    </Link>
                  ))}
              </div>
              <p className="ac-note">
                Actions open the existing authorised workflows. New service
                requests and quotations remain controlled by the
                booking/assessment process.
              </p>
            </section>
            <section className="ac-retention">
              <div>
                <p className="ac-eyebrow">GROWTH & ENGAGEMENT</p>
                <h2>
                  {data.campaign?.title ??
                    "Build lasting customer relationships"}
                </h2>
                <p>
                  {data.campaign?.body ??
                    "No active approved campaign in this scope. Manage consent and approved campaigns in the existing workspace."}
                </p>
                {allowed("campaigns") && (
                  <Link className="button" href="/admin/campaigns">
                    Manage Campaigns <ArrowUpRight size={18} />
                  </Link>
                )}
              </div>
            </section>
          </div>
        </>
      )}
    </div>
  );
}
