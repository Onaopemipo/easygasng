import { enforceStaffPrivilege } from "../staff-privileges";
import { one, type SQL, type DB } from "../db";
import {
  actor,
  allow,
  AppError,
  id,
  recentVerification,
  type Actor,
} from "../auth";
import { audit, notify } from "../governance";
import { applyAllocatedRefund } from "../reward-refunds";
import { reverseOrderRewards, restoreOrderDiscount } from "../rewards";
import { reverseServiceRewards } from "../reward-services";
import { z } from "zod";
export type ProviderRefund = {
  id: string;
  reference: string;
  transactionId: string;
  amountKobo: number;
  currency: "NGN";
  environment: "test";
  state: "pending" | "processing" | "processed" | "failed" | "needs_attention";
};
export interface RefundProvider {
  readonly environment: "test";
  findRefund(reference: string): Promise<ProviderRefund | null>;
  createRefund(input: {
    reference: string;
    transactionId: string;
    amountKobo: number;
  }): Promise<ProviderRefund>;
}
// Called only after the existing credit.decide authority and eligibility checks, in its transaction.
export async function approveProviderRefund(
  tx: SQL,
  user: Actor,
  credit: any,
  reason: string,
) {
  const existing = (
    await tx.query(
      "SELECT id,state FROM payment_refunds WHERE credit_id=$1 ORDER BY id",
      [credit.id],
    )
  ).rows;
  if (existing.length)
    return { ok: true, providerRefund: true, refunds: existing };
  if (Number(credit.amount_kobo) <= 0)
    throw new AppError(409, "A provider refund must have a positive amount.");
  const rows = (
    await tx.query(
      `SELECT p.*,a.provider_id FROM payment_postings p JOIN payment_attempts a ON a.id=p.attempt_id JOIN payment_intents i ON i.id=p.intent_id
    WHERE i.customer_id=$1 AND i.branch_id=$2 AND ((i.order_id=$3 AND $3::text IS NOT NULL) OR (i.booking_id=$4 AND $4::text IS NOT NULL)) ORDER BY p.id FOR UPDATE OF a`,
      [
        credit.customer_id,
        credit.branch_id,
        credit.order_id ?? null,
        credit.booking_id ?? null,
      ],
    )
  ).rows;
  // Mixing payment rails needs a reviewed allocation; never silently refund a cash payment to a card.
  const paid = Number(
    (await one(
      tx,
      "SELECT COALESCE(sum(amount_kobo),0) n FROM verified_payments WHERE order_id=$1 OR booking_id=$2",
      [credit.order_id ?? null, credit.booking_id ?? null],
    ))!.n,
  );
  if (
    !rows.length ||
    rows.some((r) => !r.provider_id) ||
    rows.reduce((n, r) => n + Number(r.base_kobo), 0) !== paid
  )
    throw new AppError(
      409,
      "Mixed or unmatched payments require finance allocation before a provider refund.",
    );
  let remaining = Number(credit.amount_kobo);
  const allocations = [];
  for (const p of rows) {
    const reserved = Number(
      (await one(
        tx,
        "SELECT COALESCE(sum(amount_kobo),0) n FROM payment_refunds WHERE posting_id=$1",
        [p.id],
      ))!.n,
    );
    const amount = Math.min(remaining, Number(p.base_kobo) - reserved);
    if (amount > 0) {
      allocations.push({ posting: p.id, amount });
      remaining -= amount;
    }
  }
  if (remaining)
    throw new AppError(
      409,
      "Refund exceeds the remaining verified provider principal.",
    );
  for (const a of allocations) {
    const rid = id();
    await tx.query(
      "INSERT INTO payment_refunds(id,credit_id,posting_id,reference,amount_kobo,approved_by,approval_reason) VALUES($1,$2,$3,$4,$5,$6,$7)",
      [
        rid,
        credit.id,
        a.posting,
        "eg_refund_" + rid.replaceAll("-", ""),
        a.amount,
        user.id,
        reason,
      ],
    );
  }
  await audit(tx, user, "refund.provider_approved", credit.id, "success", {
    reason,
    amountKobo: Number(credit.amount_kobo),
  });
  await notify(
    tx,
    credit.customer_id,
    "Refund approved for processing",
    "Your refund will return through the original payment provider after confirmation. No purchase-wallet credit has been created.",
    credit.id,
  );
  return { ok: true, providerRefund: true, status: "approved" };
}
async function completeCredit(tx: SQL, credit: any) {
  if (credit.status !== "pending") return;
  const legs = (
    await tx.query(
      "SELECT state,approved_by FROM payment_refunds WHERE credit_id=$1",
      [credit.id],
    )
  ).rows;
  if (!legs.length || legs.some((r) => r.state !== "processed")) return;
  const order = credit.order_id
    ? await one(tx, "SELECT * FROM orders WHERE id=$1 FOR UPDATE", [
        credit.order_id,
      ])
    : null;
  if (credit.booking_id && credit.service_refund_scope !== "excess")
    await reverseServiceRewards(tx, credit.booking_id, credit.id);
  if (order && !credit.invoice_excess) {
    if (!(await applyAllocatedRefund(tx, order, credit))) {
      await reverseOrderRewards(tx, order.id);
      await restoreOrderDiscount(tx, order.id);
    }
    const previous = Number(
      (await one(
        tx,
        "SELECT COALESCE(sum(amount_kobo),0) n FROM credit_requests WHERE order_id=$1 AND kind='refund' AND status='approved' AND invoice_excess=false",
        [order.id],
      ))!.n,
    );
    if (previous + Number(credit.amount_kobo) >= Number(order.total_kobo))
      await tx.query(
        "UPDATE orders SET payment_status='refunded' WHERE id=$1",
        [order.id],
      );
  }
  await tx.query(
    "UPDATE credit_requests SET status='approved',decided_by=$2,decided_at=now() WHERE id=$1",
    [credit.id, legs[0].approved_by],
  );
  await notify(
    tx,
    credit.customer_id,
    "Provider refund confirmed",
    `${Number(credit.amount_kobo) / 100} NGN was confirmed refunded by the payment provider. No purchase-wallet credit was created.`,
    credit.id,
  );
  await audit(
    tx,
    { id: legs[0].approved_by } as Actor,
    "refund.provider_processed",
    credit.id,
  );
}
type RefundRow = {
  id: string;
  credit_id: string;
  reference: string;
  amount_kobo: string;
  provider_id: string | null;
  transaction_id: string;
  state: string;
  lease_until: string | null;
  lease_token: string | null;
} & Record<string, any>;
export async function recoverProviderRefund(
  db: DB,
  refundId: string,
  provider: RefundProvider,
) {
  if (provider.environment !== "test")
    throw new AppError(
      503,
      "Only isolated test refund providers are supported.",
    );
  const claim = await db.transaction(async (tx) => {
    const r = await one<RefundRow>(
      tx,
      `SELECT r.*,a.provider_id AS transaction_id FROM payment_refunds r JOIN payment_postings p ON p.id=r.posting_id JOIN payment_attempts a ON a.id=p.attempt_id WHERE r.id=$1 FOR UPDATE OF r`,
      [refundId],
    );
    if (!r) throw new AppError(404, "Refund not found.");
    if (
      r.state === "processed" ||
      (r.lease_until && +new Date(r.lease_until) > Date.now())
    )
      return null;
    const lease = id();
    await tx.query(
      "UPDATE payment_refunds SET state='checking',lease_until=now()+interval '90 seconds',lease_token=$2 WHERE id=$1",
      [r.id, lease],
    );
    return { ...r, claimedLease: lease };
  });
  if (!claim) return { status: "unchanged" };
  let result: ProviderRefund;
  try {
    const found = await provider.findRefund(claim.reference);
    if (
      !found &&
      ["pending", "processing", "failed", "needs_attention"].includes(
        claim.state,
      )
    )
      throw new Error("PreviouslyObservedRefundMissing");
    result =
      found ??
      (await provider.createRefund({
        reference: claim.reference,
        transactionId: claim.transaction_id,
        amountKobo: Number(claim.amount_kobo),
      }));
    if (
      result.reference !== claim.reference ||
      result.transactionId !== claim.transaction_id ||
      result.environment !== "test" ||
      result.currency !== "NGN" ||
      result.amountKobo !== Number(claim.amount_kobo) ||
      !result.id ||
      ![
        "pending",
        "processing",
        "processed",
        "failed",
        "needs_attention",
      ].includes(result.state) ||
      (claim.provider_id && claim.provider_id !== result.id)
    )
      throw new Error("ProviderRefundMismatch");
  } catch {
    await db.transaction(async (tx) => {
      await tx.query(
        "UPDATE payment_refunds SET state='unknown',lease_until=NULL,lease_token=NULL,checked_at=now() WHERE id=$1 AND state='checking' AND lease_token=$2",
        [claim.id, claim.claimedLease],
      );
      await tx.query(
        "INSERT INTO payment_refund_observations(id,refund_id,state,source) VALUES($1,$2,'unknown','transport_unknown')",
        [id(), claim.id],
      );
    });
    return { status: "unknown" };
  }
  return db.transaction(async (tx) => {
    // Same credit -> order lock ordering as credit.decide; multi-leg workers cannot complete it twice.
    const c = await one(
      tx,
      "SELECT * FROM credit_requests WHERE id=$1 FOR UPDATE",
      [claim.credit_id],
    );
    const current = await one(
      tx,
      "SELECT * FROM payment_refunds WHERE id=$1 FOR UPDATE",
      [claim.id],
    );
    if (current?.state === "processed")
      return { status: "processed", replayed: true };
    if (current?.lease_token !== claim.claimedLease)
      return { status: current!.state, replayed: true };
    await tx.query(
      "UPDATE payment_refunds SET state=$2,provider_id=$3,lease_until=NULL,lease_token=NULL,checked_at=now() WHERE id=$1",
      [claim.id, result.state, result.id],
    );
    await tx.query(
      "INSERT INTO payment_refund_observations(id,refund_id,state,source) VALUES($1,$2,$3,'provider_verify')",
      [id(), claim.id, result.state],
    );
    await completeCredit(tx, c);
    return { status: result.state };
  });
}
export async function providerRefundAction(
  db: DB,
  token: string | null,
  input: unknown,
  provider?: RefundProvider,
) {
  const d = z.object({ id: z.string().uuid() }).strict().parse(input);
  await db.transaction(async (tx) => {
    const user = await actor(tx, token);
    enforceStaffPrivilege(user, "payment.refund.check");
    allow(user, ["owner", "finance"]);
    recentVerification(user);
    const r = await one(
      tx,
      "SELECT c.branch_id FROM payment_refunds r JOIN credit_requests c ON c.id=r.credit_id WHERE r.id=$1",
      [d.id],
    );
    if (!r) throw new AppError(404, "Refund not found.");
    allow(user, ["owner", "finance"], r.branch_id);
    await audit(tx, user, "refund.provider_check", d.id);
  });
  if (!provider) {
    const { paystackRefundRuntime } = await import("./refund-provider");
    provider = paystackRefundRuntime();
  }
  return recoverProviderRefund(db, d.id, provider);
}

export async function processProviderRefunds(
  db: DB,
  provider: RefundProvider,
  limit = 20,
) {
  const rows = (
    await db.query(
      "SELECT id FROM payment_refunds WHERE state IN ('approved','checking','pending','processing','unknown') AND (lease_until IS NULL OR lease_until<=now()) AND (checked_at IS NULL OR checked_at<now()-interval '60 seconds') ORDER BY created_at,id LIMIT $1",
      [Math.min(50, Math.max(1, limit))],
    )
  ).rows;
  const outcomes = [];
  for (const r of rows)
    outcomes.push(await recoverProviderRefund(db, r.id, provider));
  return { checked: rows.length, outcomes };
}
