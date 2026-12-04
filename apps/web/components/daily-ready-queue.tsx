"use client";
import { RelatedCustomerButton } from "./related-record-details";
import { RecordTable } from "./record-table";
import { RefreshCw, ArrowRight, ChevronLeft, ChevronRight } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { api, Notice, Modal } from "./ui";
function temporaryReadFailure(error: any) {
  return (
    error?.code === "READ_TIMEOUT" ||
    error?.name === "AbortError" ||
    error?.name === "TimeoutError" ||
    error instanceof TypeError
  );
}
export default function DailyReadyQueue({
  user,
  branch,
  onChange,
  onReview,
  refreshToken,
}: {
  user: any;
  branch: string;
  onChange: () => void;
  onReview: (id: string) => void;
  refreshToken?: number;
}) {
  const [queueTab, setQueueTab] = useState("ready"),
    [search, setSearch] = useState(""),
    [page, setPage] = useState(1),
    [alertsOpen, setAlertsOpen] = useState(false);
  const scope = [
    user.id,
    user.role,
    branch || user.branchId || user.branch_id || "lagos",
  ].join(":");
  const [actionError, setActionError] = useState("");
  const [followupError, setFollowupError] = useState("");
  const [snapshot, setSnapshot] = useState<any>(null),
    [error, setError] = useState(""),
    [working, setWorking] = useState(""),
    [message, setMessage] = useState("");
  const active = useRef<AbortController | null>(null),
    lifecycle = useRef<AbortController | null>(null),
    scopeRef = useRef(scope),
    pending = useRef(new Map<string, string>());
  scopeRef.current = scope;
  const data = snapshot?.scope === scope ? snapshot.data : null;
  async function refresh() {
    const controller = lifecycle.current;
    if (
      !controller ||
      controller.signal.aborted ||
      active.current === controller
    )
      return;
    active.current = controller;
    const requested = scope;
    const current = () =>
      !controller.signal.aborted &&
      lifecycle.current === controller &&
      scopeRef.current === requested;
    try {
      const input = { branch: scope.split(":").at(-1) };
      // Use the shared 20-second read budget, including the response body. A slow
      // first connection gets one read-only retry; lifecycle cancellation never retries.
      let next;
      for (let attempt = 0; ; attempt++) {
        try {
          next = await api(
            "daily.fulfilment?" + new URLSearchParams(input as any),
            undefined,
            { signal: controller.signal },
          );
          break;
        } catch (e: any) {
          if (!current()) return;
          if (attempt || !temporaryReadFailure(e)) throw e;
        }
      }
      if (!current()) return;
      setSnapshot({ scope: requested, data: next });
      setError("");
      try {
        await api(
          "daily.followup",
          { ...input, operationKey: crypto.randomUUID() },
          {
            signal: AbortSignal.any([
              controller.signal,
              AbortSignal.timeout(10000),
            ]),
          },
        );
        if (current()) setFollowupError("");
      } catch {
        if (current())
          setFollowupError(
            "Automatic follow-up notices are temporarily unavailable. The delivery queue is current; retry refresh to send notices.",
          );
      }
    } catch (e: any) {
      if (current())
        setError(
          temporaryReadFailure(e)
            ? "The delivery queue could not be refreshed. Check your connection and try again. Any orders shown are from the last successful refresh."
            : e.message,
        );
    } finally {
      if (active.current === controller) active.current = null;
    }
  }
  useEffect(() => {
    const controller = new AbortController();
    lifecycle.current = controller;
    setSnapshot(null);
    setAlertsOpen(false);
    setSearch("");
    setPage(1);
    setQueueTab("ready");
    setError("");
    setMessage("");
    void refresh();
    const timer = setInterval(() => {
      if (document.visibilityState === "visible") void refresh();
    }, 30000);
    const reconnect = () => void refresh();
    window.addEventListener("online", reconnect);
    return () => {
      controller.abort();
      if (active.current === controller) active.current = null;
      clearInterval(timer);
      window.removeEventListener("online", reconnect);
    };
  }, [scope]);
  useEffect(() => {
    void refresh();
  }, [refreshToken]);
  async function assign(o: any) {
    if (working || error || !data?.run) return;
    setWorking(o.id);
    setActionError("");
    setMessage("");
    const requested = scope;
    const fingerprint = JSON.stringify([scope, o.id, o.version, data.run.id]);
    if (!pending.current.has(fingerprint))
      pending.current.set(fingerprint, crypto.randomUUID());
    try {
      await api(
        "dispatch.assignToday",
        {
          orderId: o.id,
          runId: data.run.id,
          version: o.version,
          operationKey: pending.current.get(fingerprint),
        },
        { signal: AbortSignal.timeout(15000) },
      );
      if (scopeRef.current !== requested) return;
      pending.current.delete(fingerprint);
      setMessage(`${o.reference} assigned; gas reserved.`);
      await refresh();
      onChange();
    } catch (e: any) {
      if (scopeRef.current === requested) {
        setActionError(
          e.name === "TimeoutError"
            ? "Assignment was not confirmed. Refresh, then retry the same order; the request identity is retained."
            : e.message,
        );
        await refresh();
      }
    } finally {
      setWorking("");
    }
  }
  const readyCount = data?.queue.filter((o: any) => o.ready).length ?? 0;
  const reviewCount = (data?.queue.length ?? 0) - readyCount;
  const filtered = (data?.queue ?? []).filter(
    (o: any) =>
      (queueTab === "ready" ? o.ready : !o.ready) &&
      [o.reference, o.customerName, o.area]
        .join(" ")
        .toLowerCase()
        .includes(search.trim().toLowerCase()),
  );
  const pages = Math.max(1, Math.ceil(filtered.length / 5)),
    currentPage = Math.min(page, pages);
  const visible = filtered.slice((currentPage - 1) * 5, currentPage * 5);
  return (
    <section className="dispatch-ready-panel" aria-label="Ready for delivery">
      <header className="dispatch-queue-heading">
        <div>
          <h2>Delivery queue</h2>
          <p>
            Assign paid orders to today’s driver. Gas is reserved automatically.
          </p>
        </div>
        <div className="dispatch-queue-actions">
          {!!data?.alerts.length && (
            <button
              className="day-attention-button"
              onClick={() => setAlertsOpen(true)}
            >
              Needs attention <span>{data.alerts.length}</span>
            </button>
          )}
          <button
            className="day-icon-button"
            aria-label="Refresh delivery queue"
            title="Refresh delivery queue"
            disabled={!!working}
            onClick={() => void refresh()}
          >
            <RefreshCw size={16} aria-hidden="true" />
          </button>
        </div>
      </header>
      {error && <Notice type="error" message={error} />}
      {actionError && <Notice type="error" message={actionError} />}
      {message && <Notice message={message} />}
      {followupError && <Notice type="error" message={followupError} />}
      {data && !data.run && (
        <p className="dispatch-queue-guidance">
          Start the delivery day above to assign paid gas orders.
        </p>
      )}
      <div className="dispatch-queue-toolbar">
        <div className="dispatch-segments" aria-label="Queue status">
          <button
            aria-pressed={queueTab === "ready"}
            onClick={() => {
              setQueueTab("ready");
              setPage(1);
            }}
          >
            Ready to assign <span>{readyCount}</span>
          </button>
          <button
            aria-pressed={queueTab === "review"}
            onClick={() => {
              setQueueTab("review");
              setPage(1);
            }}
          >
            Needs review <span>{reviewCount}</span>
          </button>
        </div>
        <label className="dispatch-queue-search">
          <span className="sr-only">Search delivery queue</span>
          <input
            type="search"
            placeholder="Search order, customer or area…"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
          />
        </label>
      </div>
      {!data && !error ? (
        <p className="dispatch-queue-empty" role="status">
          Checking paid orders…
        </p>
      ) : (
        data && (
          <>
            <div className="dispatch-ready-table">
              <RecordTable>
                <thead>
                  <tr>
                    <th>Order / customer</th>
                    <th>Delivery area</th>
                    <th>Gas</th>
                    <th>
                      {queueTab === "ready" ? "Assignment" : "Review needed"}
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {visible.map((o: any) => (
                    <tr key={o.id}>
                      <td>
                        <button
                          data-record-open="true" className="dispatch-order-link"
                          onClick={() => onReview(o.id)}
                          aria-label={`View order ${o.reference}`}
                        >
                          <strong>{o.reference}</strong>
                          </button>
                        <small><RelatedCustomerButton orderId={o.id}>{o.customerName}</RelatedCustomerButton></small>
                      </td>
                      <td>{o.area || "Address on order"}</td>
                      <td className="dispatch-gas-cell">{o.kg} kg</td>
                      <td>
                        {o.ready ? (
                          <button
                            className="button secondary dispatch-row-action"
                            aria-label={`Assign ${o.reference} to today’s driver`}
                            disabled={!!working || !!error}
                            onClick={() => void assign(o)}
                          >
                            {working === o.id ? "Assigning…" : "Assign"}
                            <ArrowRight size={14} aria-hidden="true" />
                          </button>
                        ) : (
                          <>
                            <span className="dispatch-review-reason">
                              {o.reasons.join(". ")}
                            </span>
                            <button
                              data-record-open="true" className="dispatch-order-link"
                              onClick={() => onReview(o.id)}
                            >
                              Review order
                            </button>
                          </>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </RecordTable>
            </div>
            {!visible.length && (
              <div className="dispatch-queue-empty">
                {search
                  ? "No orders match your search."
                  : queueTab === "ready"
                    ? "No paid orders ready for assignment."
                    : "No orders need review."}
              </div>
            )}
            <footer className="dispatch-queue-pagination">
              <span>
                {filtered.length
                  ? `${(currentPage - 1) * 5 + 1}–${Math.min(currentPage * 5, filtered.length)} of ${filtered.length} orders`
                  : "0 orders"}
              </span>
              <div>
                <button
                  aria-label="Previous delivery queue page"
                  disabled={currentPage <= 1}
                  onClick={() => setPage(currentPage - 1)}
                >
                  <ChevronLeft size={16} aria-hidden="true" />
                </button>
                <span>
                  {currentPage} / {pages}
                </span>
                <button
                  aria-label="Next delivery queue page"
                  disabled={currentPage >= pages}
                  onClick={() => setPage(currentPage + 1)}
                >
                  <ChevronRight size={16} aria-hidden="true" />
                </button>
              </div>
            </footer>
            {data.truncated && (
              <p className="dispatch-queue-guidance">
                Showing the first 50 due orders. Use Tracking for the remaining
                orders.
              </p>
            )}
          </>
        )
      )}
      {alertsOpen && data && (
        <Modal
          title="Delivery follow-up"
          className="daily-day-dialog"
          onClose={() => setAlertsOpen(false)}
        >
          <p>
            Items for the office to review. Orders are never reassigned
            automatically.
          </p>
          <div className="dispatch-followup-list">
            {data.alerts.map((a: any) => (
              <article key={a.kind + a.target}>
                <p>{a.message}</p>
                {a.orderId && (
                  <button
                    className="button secondary"
                    onClick={() => {
                      setAlertsOpen(false);
                      onReview(a.orderId);
                    }}
                  >
                    Review order
                  </button>
                )}
              </article>
            ))}
          </div>
        </Modal>
      )}
    </section>
  );
}
