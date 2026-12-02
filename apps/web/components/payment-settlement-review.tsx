"use client";
import { gasMoney as money } from "../../../packages/business-rules/src/gas-pricing";
import { RecordPages } from "./compact-workspace";
import { ActionForm } from "./workflows";
import { useRef, useState } from "react";
import { api, Notice } from "./ui";
export default function PaymentSettlementReview({
  rows,
  branches,
  onDone,
}: {
  rows: any[];
  branches: any[];
  onDone?: () => void;
}) {
  const [allocated, setAllocated] = useState<string[]>([]);
  const [selected, setSelected] = useState<string[]>([]),
    [branch, setBranch] = useState(branches[0]?.id ?? ""),
    [error, setError] = useState(""),
    [result, setResult] = useState<any>(null),
    [busy, setBusy] = useState(false),
    [history, setHistory] = useState<any>(null);
  const operation = useRef<{ body: string; key: string } | null>(null);
  const eligible = rows.filter(
    (r) =>
      r.branch_id === branch &&
      r.actual_fee_kobo !== null &&
      !r.settlement_review_id &&
      !allocated.includes(r.id),
  );
  const principal = eligible
    .filter((r) => selected.includes(r.id))
    .reduce((n, r) => n + Number(r.gross_kobo) - Number(r.actual_fee_kobo), 0);
  async function loadHistory(after?: string) {
    try {
      setError("");
      const data = await api(
        "finance.settlements?" +
          new URLSearchParams({
            branchId: branch,
            ...(after ? { after } : {}),
            limit: "20",
          }),
      );
      setHistory((prev: any) =>
        after ? { ...data, rows: [...prev.rows, ...data.rows] } : data,
      );
    } catch (e: any) {
      setError(e.message);
    }
  }
  return (
    <div className="stack">
      <p>
        Match verified test collections to the payout and bank receipt
        documented by finance. This records a manual comparison; it does not
        verify a bank transfer or create revenue.
      </p>
      {error && <Notice type="error" message={error} />}
      {result && (
        <Notice
          type={result.state === "matched" ? "success" : "error"}
          message={
            result.state === "matched"
              ? "Documented amounts match. No wallet or sales entry was created."
              : `Discrepancy recorded: ${money(result.varianceKobo)}. Check the statement, then record a corrected review; the original remains in history.`
          }
        />
      )}
      <label>
        Branch
        <select
          value={branch}
          onChange={(e) => {
            setBranch(e.target.value);
            setSelected([]);
            setHistory(null);
            setResult(null);
          }}
        >
          {branches.map((b) => (
            <option key={b.id} value={b.id}>
              {b.name}
            </option>
          ))}
        </select>
      </label>
      <ActionForm
        contextual
        action="reauth"
        title="Verify identity"
        fields={[
          { name: "password", label: "Your password", type: "password" },
        ]}
        submit="Verify identity"
      />
      <form
        className="stack"
        onSubmit={async (e) => {
          e.preventDefault();
          if (busy) return;
          const form = e.currentTarget;
          const d = new FormData(form);
          setBusy(true);
          setError("");
          try {
            const toKobo = (v: FormDataEntryValue | null) => {
              const text = String(v ?? "").trim();
              if (!/^-?\d+(\.\d{1,2})?$/.test(text))
                throw new Error(
                  "Enter an amount with at most two decimal places.",
                );
              return Math.round(Number(text) * 100);
            };
            const payload = {
              branchId: branch,
              postingIds: [...selected].sort(),
              providerReference: d.get("providerReference"),
              bankReference: d.get("bankReference"),
              bankAmountKobo: toKobo(d.get("bankAmount")),
              adjustmentKobo: toKobo(d.get("adjustment")),
              adjustmentReason: d.get("reason"),
            };
            const body = JSON.stringify(payload);
            if (operation.current?.body !== body)
              operation.current = { body, key: crypto.randomUUID() };
            const r = await api("finance.settlement.review", {
              ...payload,
              requestKey: operation.current!.key,
            });
            setResult(r);
            if (r.state === "matched") {
              setAllocated((prev) => [...prev, ...selected]);
              setSelected([]);
            }
            await loadHistory();
            onDone?.();
          } catch (e: any) {
            setError(e.message);
          } finally {
            setBusy(false);
          }
        }}
      >
        <fieldset disabled={busy}>
          <legend>Collections on the current page</legend>
          {!eligible.length && (
            <p>No collections with verified provider fees on this page.</p>
          )}
          {
            <RecordPages rows={eligible}>
              {(visible) =>
                visible.map((r) => (
                  <label key={r.id} className="check">
                    <input
                      type="checkbox"
                      checked={selected.includes(r.id)}
                      onChange={(e) =>
                        setSelected((prev) =>
                          e.target.checked
                            ? [...prev, r.id]
                            : prev.filter((v) => v !== r.id),
                        )
                      }
                    />
                    {r.provider_reference} · net{" "}
                    {money(Number(r.gross_kobo) - Number(r.actual_fee_kobo))}
                  </label>
                ))
              }
            </RecordPages>
          }
        </fieldset>
        <p>
          Selected provider net: <strong>{money(principal)}</strong>
        </p>
        <label>
          Payout reference
          <input
            name="providerReference"
            required
            minLength={3}
            maxLength={100}
          />
        </label>
        <label>
          Bank statement reference
          <input name="bankReference" required minLength={3} maxLength={100} />
        </label>
        <label>
          Bank receipt (₦)
          <input name="bankAmount" type="number" required min="0" step="0.01" />
        </label>
        <label>
          Documented adjustment (₦)
          <input
            name="adjustment"
            type="number"
            required
            step="0.01"
            defaultValue="0"
          />
        </label>
        <label>
          Statement evidence and adjustment explanation
          <textarea name="reason" required minLength={10} maxLength={1000} />
        </label>
        <button className="button" disabled={busy || !selected.length}>
          {busy ? "Recording review…" : "Record payout comparison"}
        </button>
      </form>
      <button
        type="button"
        className="button secondary"
        disabled={busy}
        onClick={() => loadHistory()}
      >
        View reconciliation history
      </button>
      {history && (
        <>
          <ul>
            {history.rows.map((r: any) => (
              <li key={r.id}>
                {r.provider_reference} · {r.state} · variance{" "}
                {money(r.variance_kobo)}
              </li>
            ))}
          </ul>
          {history.hasMore && (
            <button
              type="button"
              className="button secondary"
              onClick={() => loadHistory(history.nextCursor)}
            >
              Load earlier reviews
            </button>
          )}
        </>
      )}
    </div>
  );
}
