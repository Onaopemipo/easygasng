import { z } from "zod";
import { one, type SQL } from "../db";
import {
  allow,
  AppError,
  id,
  digest,
  recentVerification,
  type Actor,
} from "../auth";
import { audit } from "../governance";
export async function settlementAction(
  tx: SQL,
  action: string,
  user: Actor,
  input: unknown,
) {
  if (!["finance.settlements", "finance.settlement.review"].includes(action))
    return undefined;
  allow(user, ["owner", "finance"]);
  if (action === "finance.settlements") {
    const d = z
      .object({
        branchId: z.string().min(1).max(100),
        after: z.string().uuid().optional(),
        limit: z.coerce.number().int().min(1).max(50).default(20),
      })
      .strict()
      .parse(input);
    allow(user, ["owner", "finance"], d.branchId);
    if (
      d.after &&
      !(await one(
        tx,
        "SELECT id FROM payment_settlement_reviews WHERE id=$1 AND branch_id=$2",
        [d.after, d.branchId],
      ))
    )
      throw new AppError(400, "Choose a valid reconciliation cursor.");
    const rows = (
      await tx.query(
        `SELECT id,provider_reference,bank_reference,bank_amount_kobo,adjustment_kobo,expected_kobo,variance_kobo,state,created_at FROM payment_settlement_reviews WHERE branch_id=$1 AND ($2::text IS NULL OR (created_at,id)<(SELECT created_at,id FROM payment_settlement_reviews WHERE id=$2)) ORDER BY created_at DESC,id DESC LIMIT $3`,
        [d.branchId, d.after ?? null, d.limit + 1],
      )
    ).rows;
    const hasMore = rows.length > d.limit;
    if (hasMore) rows.pop();
    return { rows, hasMore, nextCursor: hasMore ? rows.at(-1)!.id : null };
  }
  recentVerification(user);
  const d = z
    .object({
      branchId: z.string().min(1).max(100),
      providerReference: z.string().trim().min(3).max(100),
      bankReference: z.string().trim().min(3).max(100),
      bankAmountKobo: z.number().int().min(0).max(1_000_000_000_000),
      postingIds: z.array(z.string().uuid()).min(1).max(200),
      adjustmentKobo: z
        .number()
        .int()
        .min(-1_000_000_000_000)
        .max(1_000_000_000_000)
        .default(0),
      adjustmentReason: z.string().trim().min(10).max(1000),
      requestKey: z.string().uuid(),
    })
    .strict()
    .parse(input);
  allow(user, ["owner", "finance"], d.branchId);
  if (new Set(d.postingIds).size !== d.postingIds.length)
    throw new AppError(400, "Each collection must appear once.");
  d.postingIds.sort();
  const hash = digest(JSON.stringify({ ...d, requestKey: undefined }));
  // Branch serialisation protects empty-set races without ever locking immutable postings.
  await one(tx, "SELECT id FROM branches WHERE id=$1 FOR UPDATE", [d.branchId]);
  const old = await one(
    tx,
    "SELECT * FROM payment_settlement_reviews WHERE request_key=$1",
    [d.requestKey],
  );
  if (old) {
    if (old.request_hash !== hash)
      throw new AppError(409, "Reconciliation key conflicts with this review.");
    return {
      id: old.id,
      state: old.state,
      varianceKobo: Number(old.variance_kobo),
      replayed: true,
    };
  }
  if (
    await one(
      tx,
      "SELECT id FROM payment_settlement_reviews WHERE state='matched' AND (lower(provider_reference)=lower($1) OR lower(bank_reference)=lower($2))",
      [d.providerReference, d.bankReference],
    )
  )
    throw new AppError(
      409,
      "This payout or bank receipt is already reconciled.",
    );
  const rows = (
    await tx.query(
      `SELECT p.id,p.provider_reference,p.gross_kobo,p.actual_fee_kobo FROM payment_postings p JOIN payment_intents i ON i.id=p.intent_id WHERE p.id=ANY($1::text[]) AND i.branch_id=$2 ORDER BY p.id`,
      [d.postingIds, d.branchId],
    )
  ).rows;
  if (rows.length !== d.postingIds.length)
    throw new AppError(404, "A collection is unavailable in this branch.");
  if (rows.some((r) => r.actual_fee_kobo === null))
    throw new AppError(
      409,
      "Verify all provider fees before matching a bank receipt.",
    );
  if (
    await one(
      tx,
      "SELECT posting_id FROM payment_settlement_items WHERE posting_id=ANY($1::text[]) LIMIT 1",
      [d.postingIds],
    )
  )
    throw new AppError(
      409,
      "A collection is already allocated to a reconciled payout.",
    );
  const expected = rows.reduce(
    (n, r) => n + BigInt(r.gross_kobo) - BigInt(r.actual_fee_kobo),
    BigInt(d.adjustmentKobo),
  );
  if (expected < 0n || expected > 1_000_000_000_000n)
    throw new AppError(
      409,
      "The documented payout amount is outside the supported range.",
    );
  const variance = BigInt(d.bankAmountKobo) - expected;
  const state = variance === 0n ? "matched" : "discrepancy";
  const rid = id();
  await tx.query(
    "INSERT INTO payment_settlement_reviews(id,branch_id,provider_reference,bank_reference,bank_amount_kobo,adjustment_kobo,adjustment_reason,expected_kobo,variance_kobo,state,snapshot,request_key,request_hash,reviewed_by) VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14)",
    [
      rid,
      d.branchId,
      d.providerReference,
      d.bankReference,
      d.bankAmountKobo,
      d.adjustmentKobo,
      d.adjustmentReason,
      String(expected),
      String(variance),
      state,
      JSON.stringify({
        source: "staff_documented_test_statement",
        collections: rows,
      }),
      d.requestKey,
      hash,
      user.id,
    ],
  );
  if (state === "matched")
    for (const row of rows)
      await tx.query(
        "INSERT INTO payment_settlement_items(posting_id,review_id) VALUES($1,$2)",
        [row.id, rid],
      );
  await audit(tx, user, "payment.settlement_review", rid, "success", {
    state,
    varianceKobo: String(variance),
  });
  return {
    id: rid,
    state,
    varianceKobo: Number(variance),
    expectedKobo: Number(expected),
  };
}
