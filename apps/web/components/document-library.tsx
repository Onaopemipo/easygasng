"use client";
import { useRetainedReadState } from "./retained-read-state";
import { RecordTable } from "./record-table";
import { SectionLoadingFallback } from "./easygas-loader";
import React, { useEffect, useRef, useState } from "react";
import { api, Notice, Modal } from "./ui";
import {InventoryActionMenu} from "./inventory-action-menu";
import {ReconciliationInvoiceActions,type InvoiceTask} from "./reconciliation-invoice-actions";
import "../app/inventory-compact.css";
import { FinancialDocumentPreview } from "./financial-document";
import { documentMoney } from "../../../packages/business-rules/src/financial-document";
export function DocumentLibrary({
  initialType = "all",
  compact = false,
  pageSize = 20,
  manage = false,
  onFinancialChange,
}: {
  initialType?: "all" | "invoice" | "receipt";
  compact?: boolean;
  pageSize?: 8 | 20;
  manage?: boolean;
  onFinancialChange?: () => void;
}) {
  const [error, setError] = useState(""),
    [search, setSearch] = useState(""),
    [filters, setFilters] = useState({
      search: "",
      type: initialType,
      branchId: "",
      status: "all",
      from: "",
      to: "",
      page: 1,
    }),
    [selected, setSelected] = useState<any>(null),
    [busy, setBusy] = useState(false),
    [revision, setRevision] = useState(0);
  const [data, setData] = useRetainedReadState<any>("documents:" + JSON.stringify([filters, pageSize, manage]), null);
  const [task,setTask]=useState<InvoiceTask|null>(null);
  const generation = useRef(0);
  useEffect(() => {
    const current = ++generation.current;
    setBusy(true);
    setError("");
    const q = new URLSearchParams(
      Object.entries(filters)
        .filter(([, v]) => v !== "")
        .map(([k, v]) => [k, String(v)]),
    );
    if (pageSize !== 20) q.set("pageSize", String(pageSize));
    api("documents.list?" + q)
      .then((r) => {
        if (generation.current === current) setData(r);
      })
      .catch((e) => {
        if (generation.current === current) {
          setData(null);
          setSelected(null);
          setTask(null);
          setError(e.message);
        }
      })
      .finally(() => {
        if (generation.current === current) setBusy(false);
      });
    return () => {
      generation.current++;
    };
  }, [filters, revision, pageSize]);
  const extraFilters = (
    <>
      <label>
        Document status
        <select
          aria-label="Document status"
          value={filters.status}
          onChange={(e) =>
            setFilters((v) => ({ ...v, status: e.target.value, page: 1 }))
          }
        >
          {[
            "all",
            "Unpaid invoice",
            "Partially paid invoice",
            "Paid invoice",
            "Voided invoice",
            "Reconciliation required",
            "Payment Verified",
          ].map((s) => (
            <option key={s} value={s}>
              {s === "all" ? "All statuses" : s}
            </option>
          ))}
        </select>
      </label>
      {data?.branches?.length > 1 && (
        <label>
          Branch
          <select
            aria-label="Document branch"
            value={filters.branchId}
            onChange={(e) =>
              setFilters((v) => ({ ...v, branchId: e.target.value, page: 1 }))
            }
          >
            <option value="">All authorised branches</option>
            {data.branches.map((b: any) => (
              <option key={b.id} value={b.id}>
                {b.name}
              </option>
            ))}
          </select>
        </label>
      )}
      <label>
        From (Lagos)
        <input
          type="date"
          value={filters.from}
          onChange={(e) =>
            setFilters((v) => ({ ...v, from: e.target.value, page: 1 }))
          }
        />
      </label>
      <label>
        To (Lagos)
        <input
          type="date"
          value={filters.to}
          onChange={(e) =>
            setFilters((v) => ({ ...v, to: e.target.value, page: 1 }))
          }
        />
      </label>
    </>
  );
  return (
    <section
      className={`surface stack document-library ${compact ? "co-documents" : ""}`}
      aria-label="Invoices and payment receipts"
    >
      <div className="compact-toolbar"><h2>{compact ? "Invoices & receipts" : "Invoices & Payment Receipts"}</h2>
        {manage && data?.canManage && <div className="inv-heading-actions"><button className="button secondary" disabled={busy} onClick={()=>setTask({mode:'draft'})}>Manage drafts</button><button className="button" disabled={busy} onClick={()=>setTask({mode:'create'})}>Create invoice</button></div>}
      </div>
      <p>
        {compact
          ? "View and download your issued invoices and verified payment receipts."
          : "EasyGas invoices show what you owe. EasyGas receipts confirm verified payments. Test receipts are clearly labelled. Manual credits and POS records remain in their existing histories."}
      </p>
      <form
        className="document-library-filters"
        onSubmit={(e) => {
          e.preventDefault();
          setFilters((v) => ({ ...v, search, page: 1 }));
        }}
      >
        <label>
          Search documents
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Number, source reference or customer"
            maxLength={100}
          />
        </label>
        <label>
          Document type
          <select
            aria-label="Document type"
            value={filters.type}
            onChange={(e) =>
              setFilters((v) => ({
                ...v,
                type: e.target.value as typeof initialType,
                page: 1,
              }))
            }
          >
            <option value="all">All documents</option>
            <option value="invoice">Invoices</option>
            <option value="receipt">Payment receipts</option>
          </select>
        </label>
        {compact ? (
          <details className="co-document-filters">
            <summary>
              More filters
              {filters.status !== "all" ||
              filters.from ||
              filters.to ||
              filters.branchId
                ? " · Applied"
                : ""}
            </summary>
            <div>{extraFilters}</div>
          </details>
        ) : (
          extraFilters
        )}
        <button className="button secondary" disabled={busy}>
          Search
        </button>
        <button
          className="button secondary"
          type="button"
          disabled={busy}
          onClick={() => setRevision((n) => n + 1)}
        >
          Refresh
        </button>
      </form>
      {manage && <p className="muted">Create invoices from existing orders or bookings. Use each invoice’s actions to view, correct or void it; issued records and verified payments are retained.</p>}
      {error && <Notice type="error" message={error} />}{" "}
      {busy && <SectionLoadingFallback />}
      {data && !busy && (
        <>
          <p>{data.total} matching documents</p>
          {data.rows.length ? (
            <div className="table-scroll">
              <RecordTable>
                <thead>
                  <tr>
                    <th scope="col">Document</th>
                    <th scope="col">Status</th>
                    <th scope="col">
                      {compact ? "Balance / amount paid" : "Amount"}
                    </th>
                    <th scope="col">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {data.rows.map((r: any) => (
                    <tr key={r.id}>
                      <td data-label="Document">
                        {r.model?.title ?? "Invoice"}{pageSize === 8 ? " · " : <br />}{r.number}
                        <small>{r.model?.issuedAt ?? r.issuedAt}</small>
                      </td>
                      <td data-label="Status">
                        {r.status ?? r.model?.status}
                        {r.issue && <small>Needs document review</small>}
                        {r.model?.sandbox && <strong> · SANDBOX</strong>}
                      </td>
                      <td
                        data-label={
                          compact && r.type === "invoice"
                            ? "Balance due"
                            : "Amount paid"
                        }
                      >
                        {documentMoney(
                          r.model?.totals.find((t: any) => t.emphasis)
                            ?.amountKobo ?? null,
                        )}
                      </td>
                      <td data-label="Actions">
                        <InventoryActionMenu label={'Document actions for '+r.number}>
                          <button type="button" role="menuitem" data-record-open="true" onClick={()=>setSelected(r)}>{r.issue?'View document issue':'View document'}</button>
                          {r.downloadUrl && <button type="button" role="menuitem" onClick={()=>window.location.assign(r.downloadUrl)}>Download PDF</button>}
                          {manage && data.canManage && r.source && <button type="button" role="menuitem" onClick={()=>setTask({mode:'correct',source:r.source})}>Correct / void invoice</button>}
                        </InventoryActionMenu>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </RecordTable>
            </div>
          ) : (
            <p>No matching issued documents.</p>
          )}
          <nav aria-label="Document pages">
            <button
              className="button secondary"
              disabled={busy || data.page <= 1}
              onClick={() => setFilters((v) => ({ ...v, page: v.page - 1 }))}
            >
              Previous
            </button>
            <span> Page {data.page} </span>
            <button
              className="button secondary"
              disabled={busy || data.page * data.pageSize >= data.total}
              onClick={() => setFilters((v) => ({ ...v, page: v.page + 1 }))}
            >
              Next
            </button>
          </nav>
        </>
      )}
      {task && <ReconciliationInvoiceActions task={task} onClose={()=>{setTask(null);setRevision(v=>v+1);onFinancialChange?.()}}/>}
      {selected && (
        <Modal title={selected.model?.title ?? "Document needs review"} onClose={() => setSelected(null)}>
          <div className="issued-order-invoice">
            {selected.model ? <FinancialDocumentPreview model={selected.model} /> : <><h3>{selected.number}</h3><Notice type="error" message={selected.issue}/><p>Source: {selected.source?.reference ?? "Recorded invoice source"}</p></>}
            {selected.downloadUrl && <a className="button" href={selected.downloadUrl}>Download PDF</a>}
            {selected.model && <button className="button secondary" onClick={() => window.print()}>
              Print selected document
            </button>}
          </div>
        </Modal>
      )}
    </section>
  );
}
