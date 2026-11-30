"use client";
import { useEffect, useRef, useState } from "react";
import { api, Notice } from "./ui";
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
  return (
    <section className="panel stack" aria-label="Ready for delivery">
      <header>
        <h2>Ready for delivery</h2>
        <p>Office assigns each order. Gas is reserved automatically.</p>
      </header>
      {data &&
        (data.run ? (
          <p>
            <strong>{data.run.driverName}</strong> · {data.run.vehicle} ·{" "}
            {data.run.availableKg} kg available
          </p>
        ) : (
          <p>Start the delivery day above to assign paid gas orders.</p>
        ))}
      {error && <Notice type="error" message={error} />}{" "}
      {actionError && <Notice type="error" message={actionError} />}{" "}
      {message && <Notice message={message} />}
      {followupError && <Notice type="error" message={followupError} />}
      <button
        className="button secondary"
        disabled={!!working}
        onClick={() => void refresh()}
      >
        Refresh delivery queue
      </button>
      {!data && !error ? (
        <p role="status">Checking paid orders…</p>
      ) : (
        data && (
          <>
            {data.alerts.length > 0 && (
              <aside aria-label="Needs attention">
                <h3>Needs attention</h3>
                {data.alerts.map((a: any) => (
                  <p key={a.kind + a.target}>
                    {a.message}
                    {a.orderId && (
                      <button
                        className="button secondary"
                        onClick={() => onReview(a.orderId)}
                      >
                        Review order
                      </button>
                    )}
                  </p>
                ))}
              </aside>
            )}
            {data.queue
              .filter((o: any) => o.ready)
              .map((o: any) => (
                <article className="panel" key={o.id}>
                  <strong>
                    {o.reference} · {o.customerName}
                  </strong>
                  <p>
                    {o.kg} kg · {o.area}
                  </p>
                  <button
                    className="button"
                    disabled={!!working || !!error}
                    onClick={() => void assign(o)}
                  >
                    {working === o.id
                      ? "Assigning…"
                      : "Assign to today’s driver"}
                  </button>
                </article>
              ))}
            {!data.queue.some((o: any) => o.ready) && (
              <p>No paid orders ready for assignment.</p>
            )}
            <details>
              <summary>
                Orders needing review (
                {data.queue.filter((o: any) => !o.ready).length})
              </summary>
              {data.queue
                .filter((o: any) => !o.ready)
                .map((o: any) => (
                  <article key={o.id}>
                    <strong>
                      {o.reference} · {o.customerName}
                    </strong>
                    <p>{o.reasons.join(". ")}</p>
                    <button
                      className="button secondary"
                      onClick={() => onReview(o.id)}
                    >
                      Review order
                    </button>
                  </article>
                ))}
            </details>
            {data.truncated && (
              <p>
                Showing the first 50 due orders. Use order tracking for the
                remaining orders.
              </p>
            )}
          </>
        )
      )}
    </section>
  );
}
