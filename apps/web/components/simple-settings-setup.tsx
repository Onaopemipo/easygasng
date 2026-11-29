"use client";
import { useEffect, useState } from "react";
import Link from "./workspace-link";
import { api } from "./ui";
export default function SimpleSettingsSetup({
  scope,
  refresh,
  onScope,
}: {
  scope: string;
  refresh: number;
  onScope: (scope: string) => void;
}) {
  const [state, setState] = useState<{
      scope: string;
      data?: any;
      error?: string;
    }>({ scope }),
    [retry, setRetry] = useState(0);
  useEffect(() => {
    let live = true;
    const controller = new AbortController();
    setState((s) => (s.scope === scope ? s : { scope }));
    api("settings.setup?scope=" + encodeURIComponent(scope), undefined, {
      signal: controller.signal,
    })
      .then((data) => {
        if (live) setState({ scope, data });
      })
      .catch((e) => {
        if (live && !controller.signal.aborted)
          setState({ scope, error: e.message });
      });
    return () => {
      live = false;
      controller.abort();
    };
  }, [scope, refresh, retry]);
  const data = state.scope === scope ? state.data : undefined;
  return (
    <section
      className="surface simple-settings-setup"
      aria-label="Gas business setup"
    >
      <div className="section-heading">
        <div>
          <h2>Gas business setup</h2>
          <p>Set up once. Run your day from Deliveries.</p>
        </div>
        <Link className="button" href="/admin/deliveries">
          Open Deliveries
        </Link>
      </div>
      {data?.branches?.length > 1 ? (
        <label>
          Settings branch
          <select value={scope} onChange={(e) => onScope(e.target.value)}>
            {data.branches.map((b: any) => (
              <option key={b.id} value={b.id}>
                {b.name}
                {b.active ? "" : " (inactive)"}
              </option>
            ))}
          </select>
        </label>
      ) : (
        <p>Settings branch: {data?.branch?.name ?? scope}</p>
      )}
      {state.error ? (
        <p role="alert">
          {state.error}{" "}
          <button
            type="button"
            className="button secondary"
            onClick={() => setRetry((n) => n + 1)}
          >
            Retry setup check
          </button>
        </p>
      ) : !data ? (
        <p role="status">Checking business setup…</p>
      ) : (
        <>
          <p>{data.operatingScope}</p>
          <details>
            <summary>
              Setup checklist ·{" "}
              {data.checks.filter((c: any) => c.status === "configured").length}{" "}
              of {data.checks.length} configured
            </summary>
            <ul>
              {data.checks.map((c: any) => (
                <li key={c.id}>
                  <Link href={c.href}>
                    <strong>{c.label}</strong>
                  </Link>{" "}
                  ·{" "}
                  {c.status === "configured"
                    ? "Configured"
                    : c.status === "test_mode"
                      ? "Test mode"
                      : c.status === "review"
                        ? "Review payment options"
                        : "Needs attention"}
                  <p>{c.detail}</p>
                </li>
              ))}
            </ul>
            <p>
              Orders still check payment, coverage and available gas. Test-mode
              payments are not live payment readiness.
            </p>
          </details>
        </>
      )}
    </section>
  );
}
