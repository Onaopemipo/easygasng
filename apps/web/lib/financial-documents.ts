import { z } from "zod";
import { allow, AppError, type Actor } from "./auth";
import { type SQL, one } from "./db";
import { invoiceAction } from "./invoices";
import { serviceInvoiceAction } from "./service-invoices";
import { paymentReceipt } from "./payments/documents";
import { financialDocument, documentDate, easyGasReceiptDownloadUrl } from "../../../packages/business-rules/src/financial-document";
import { audit } from "./governance";
export async function financialDocuments(tx: SQL, user: Actor, input: unknown) {
  allow(user, ["customer", "commercial", "owner", "finance"]);
  if (["owner", "finance"].includes(user.role) && user.privilege_overrides?.["finance.view"] === "deny") throw new AppError(403,"Financial document access has been revoked.");
  const d = z
    .object({
      search: z.string().trim().max(100).default(""),
      type: z.enum(["all", "invoice", "receipt"]).default("all"),
      status: z
        .enum([
          "all",
          "Unpaid invoice",
          "Partially paid invoice",
          "Paid invoice",
          "Voided invoice",
          "Reconciliation required",
          "Payment Verified",
        ])
        .default("all"),
      branchId: z.string().min(1).max(100).optional(),
      from: z.iso.date().optional(),
      to: z.iso.date().optional(),
      page: z.coerce.number().int().positive().max(100000).default(1),
      pageSize: z.coerce.number().int().min(1).max(20).default(20),
    })
    .strict()
    .parse(input);
  if (d.from && d.to && d.from > d.to)
    throw new AppError(400, "Choose an ordered date range.");
  const customer = ["customer", "commercial"].includes(user.role);
  if (
    d.branchId &&
    (customer || user.role !== "owner") &&
    d.branchId !== user.branch_id
  )
    throw new AppError(403, "Documents belong to your authorised scope.");
  const branch = customer
    ? null
    : user.role === "owner"
      ? (d.branchId ?? null)
      : user.branch_id;
  if (!customer && user.role !== "owner" && !branch)
    throw new AppError(403, "A finance branch is required.");
  const sql = `WITH documents AS (
 SELECT i.id,'invoice'::text AS type,i.order_id,i.booking_id,NULL::text AS intent_id,i.invoice_number AS number,i.issued_at AS issued_at,i.customer_id,i.branch_id,COALESCE(o.reference,b.reference,'') AS reference,COALESCE(i.snapshot->'customer'->>'name','') AS customer_name
 FROM customer_invoices i LEFT JOIN orders o ON o.id=i.order_id LEFT JOIN service_bookings b ON b.id=i.booking_id
 UNION ALL
 SELECT p.id,'receipt',NULL,NULL,i.id,'TEST-'||p.id,p.created_at,i.customer_id,i.branch_id,p.provider_reference,COALESCE(i.quote->'documentSnapshot'->'customer'->>'name',u.name,'') FROM payment_postings p JOIN payment_intents i ON i.id=p.intent_id JOIN users u ON u.id=i.customer_id
 ) SELECT * FROM documents WHERE ($1::text IS NULL OR customer_id=$1) AND ($2::text IS NULL OR branch_id=$2) AND ($3='all' OR type=$3) AND ($4='' OR position(lower($4) IN lower(number||' '||reference||' '||customer_name))>0) AND ($5::date IS NULL OR (issued_at AT TIME ZONE 'Africa/Lagos')::date >= $5::date) AND ($6::date IS NULL OR (issued_at AT TIME ZONE 'Africa/Lagos')::date <= $6::date)`;
  const args = [
    customer ? user.id : null,
    branch,
    d.type,
    d.search,
    d.from ?? null,
    d.to ?? null,
  ];
  const count = Number(
    (await one(tx, `SELECT count(*) n FROM (${sql}) q`, args))!.n,
  );
  // Status comes from the canonical source adapters, not a duplicate SQL money/state engine.
  // Fail explicitly when that read budget is exceeded; never filter only a page and fake counts.
  if (d.status !== "all" && count > 100)
    throw new AppError(
      409,
      "Narrow the date, branch or search range to100 or fewer documents before filtering by status.",
    );
  const selected = (
    await tx.query(
      sql +
        ` ORDER BY issued_at DESC,id DESC LIMIT ${d.status === "all" ? d.pageSize : 100} OFFSET $7`,
      [...args, d.status === "all" ? (d.page - 1) * d.pageSize : 0],
    )
  ).rows;
  const rows = [];
  for (const r of selected) {
    const invoice =
      r.type === "receipt"
        ? await paymentReceipt(tx, user, r.intent_id)
        : r.booking_id
          ? (
              await serviceInvoiceAction(tx, user, "invoice.service", {
                bookingId: r.booking_id,
              })
            ).invoice
          : (
              await invoiceAction(tx, user, "invoice.order", {
                orderId: r.order_id,
              })
            ).invoice;
    if (!invoice) continue;
    // Keep incomplete historical records visible; never invent an issued snapshot.
    let model = null;
    let issue = null;
    try { model = financialDocument(invoice); }
    catch (error) {
      const dataErrors = new Set(["Issued document snapshot required.", "Invalid financial amount.", "Invalid item quantity.", "Document line limit exceeded.", "Document content limit exceeded."]);
      if (!(error instanceof Error) || !dataErrors.has(error.message)) throw error;
      issue = "The original issued snapshot is incomplete or invalid. Finance must review the source record; no replacement amount or PDF has been generated.";
    }
    rows.push({
      id: r.id,
      type: r.type,
      number: r.number,
      model,
      issue,
      status: model?.status ?? "Reconciliation required",
      issuedAt: documentDate(r.issued_at),
      source: r.type === "invoice" ? {kind:r.booking_id ? "service" : "order",id:r.booking_id ?? r.order_id,reference:r.reference} : null,
      downloadUrl:
        !model ? null : r.type === "receipt"
          ? easyGasReceiptDownloadUrl(r.intent_id)
          : `/api/invoices/${r.booking_id ?? r.order_id}${r.booking_id ? "?source=service" : ""}`,
    });
  }
  await audit(tx, user, "documents.list_viewed", user.id, "success", {
    branch,
    type: d.type,
    page: d.page,
  });
  const filtered =
    d.status === "all" ? rows : rows.filter((r) => r.status === d.status);
  return {
    rows:
      d.status === "all"
        ? filtered
        : filtered.slice((d.page - 1) * d.pageSize, d.page * d.pageSize),
    total: d.status === "all" ? count : filtered.length,
    page: d.page,
    pageSize: d.pageSize,
    canManage: ["owner", "finance"].includes(user.role) && user.privilege_overrides?.["finance.manage"] !== "deny" && user.privilege_overrides?.["finance.view"] !== "deny",
    branches: customer
      ? []
      : (
          await tx.query(
            "SELECT id,name FROM branches WHERE ($1::text IS NULL OR id=$1) ORDER BY name",
            [user.role === "owner" ? null : user.branch_id],
          )
        ).rows,
  };
}
