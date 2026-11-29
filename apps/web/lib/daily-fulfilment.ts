import { z } from "zod";
import { allow, AppError, id, type Actor } from "./auth";
import { one, type SQL } from "./db";
import { audit, notify } from "./governance";
import { dispatchCentre } from "./dispatch-centre";
import { lagosDate } from "../../../packages/business-rules/src/dispatch-centre";

/** Canonical read model. A poll never assigns an order or creates a measurement. */
export async function dailyFulfilment(tx: SQL, user: Actor, input: unknown) {
  allow(user, ["owner", "manager"]);
  const d = z
    .object({ branch: z.string().min(1).max(100).optional() })
    .strict()
    .parse(input ?? {});
  const branch = d.branch || user.branch_id || "lagos";
  allow(user, ["owner", "manager"], branch);
  if (
    !(await one(tx, "SELECT id FROM branches WHERE id=$1 AND active", [branch]))
  )
    throw new AppError(403, "Choose an active authorised branch.");
  const run = await one(
    tx,
    `SELECT r.*,v.label,u.name driver_name FROM daily_delivery_runs r JOIN driver_vehicles v ON v.id=r.vehicle_id JOIN users u ON u.id=r.driver_id WHERE r.branch_id=$1 AND r.state='active'`,
    [branch],
  );
  const availableGrams = run
    ? Number(run.opening_grams) +
      Number(run.added_grams) -
      Number(run.supplied_grams) -
      Number(run.committed_grams)
    : 0;
  // Bounded page, oldest due orders first. Future orders retain their schedule.
  const orders = (
    await tx.query(
      `SELECT o.*,u.name customer_name,
    COALESCE((SELECT sum(g.grams) FROM order_gas_lines g WHERE g.order_id=o.id),0) gas_grams,
    EXISTS(SELECT 1 FROM order_items i WHERE i.order_id=o.id) has_products,
    COALESCE((SELECT sum(p.amount_kobo) FROM verified_payments p WHERE p.order_id=o.id),0) paid_kobo
    FROM orders o JOIN users u ON u.id=o.customer_id WHERE o.branch_id=$1 AND o.delivery_date<=$2
    AND o.status IN ('placed','accepted','preparing') ORDER BY o.delivery_date,o.created_at,o.id LIMIT 51`,
      [branch, lagosDate()],
    )
  ).rows;
  const queue = [];
  for (const o of orders.slice(0, 50)) {
    const reasons: string[] = [];
    if (
      o.payment_status !== "verified" ||
      BigInt(o.paid_kobo) < BigInt(o.total_kobo)
    )
      reasons.push("Payment needs verification");
    if (o.has_products || Number(o.gas_grams) <= 0)
      reasons.push("Review this product or mixed order in order details");
    if (!run) reasons.push("Start the delivery day first");
    if (run && Number(o.gas_grams) > availableGrams)
      reasons.push("Not enough available gas on today’s vehicle");
    if (!reasons.length) {
      const candidates: any = await dispatchCentre(
        tx,
        user,
        "dispatch.candidates",
        { orderId: o.id },
      );
      if (!candidates.writesEnabled)
        reasons.push("Dispatch changes are unavailable");
      reasons.push(...candidates.orderReadiness.reasons);
      const driver = candidates.candidates.find(
        (c: any) => c.id === run!.driver_id,
      );
      if (!driver || driver.readiness.ready !== true)
        reasons.push(
          ...(driver?.readiness.reasons?.length
            ? driver.readiness.reasons
            : ["Today’s driver or vehicle needs review"]),
        );
    }
    queue.push({
      id: o.id,
      reference: o.reference,
      customerName: o.customer_name,
      area: o.address?.zone || o.address?.area,
      kg: Number(o.gas_grams) / 1000,
      version: Number(o.tracking_version),
      ready: reasons.length === 0,
      reasons: [...new Set(reasons)],
    });
  }
  const alerts: {
    kind: string;
    target: string;
    orderId?: string;
    message: string;
  }[] = [];
  if (run) {
    const unaccepted = (
      await tx.query(
        `SELECT a.id,o.id order_id,o.reference FROM delivery_attempts a JOIN orders o ON o.id=a.order_id WHERE o.branch_id=$1 AND o.driver_id=$2 AND o.status='assigned' AND a.state='assigned' AND a.requires_ack AND a.created_at<=$3::timestamptz-interval '10 minutes' AND NOT EXISTS(SELECT 1 FROM dispatch_responses x WHERE x.attempt_id=a.id)`,
        [branch, run.driver_id, new Date().toISOString()],
      )
    ).rows;
    for (const a of unaccepted)
      alerts.push({
        kind: "daily_unaccepted",
        target: a.id,
        orderId: a.order_id,
        message: `${a.reference}: driver has not accepted for 10 minutes. Contact the driver.`,
      });
    const pending = (
      await tx.query(
        `SELECT a.id,o.id order_id,o.reference FROM daily_delivery_allocations a JOIN orders o ON o.id=a.order_id JOIN daily_delivery_refills f ON f.allocation_id=a.id WHERE a.run_id=$1 AND a.state='supplied' AND o.status='out_for_delivery' AND f.recorded_at<=$2::timestamptz-interval '10 minutes'`,
        [run.id, new Date().toISOString()],
      )
    ).rows;
    for (const a of pending)
      alerts.push({
        kind: "daily_evidence",
        target: a.id,
        orderId: a.order_id,
        message: `${a.reference}: gas supplied; photo or delivery confirmation is still pending after 10 minutes.`,
      });
    if (
      availableGrams <= Number(run.opening_grams) * 0.1 ||
      queue.some((o) =>
        o.reasons.includes("Not enough available gas on today’s vehicle"),
      )
    )
      alerts.push({
        kind: "daily_low_gas",
        target: run.id,
        message: `${Math.max(0, availableGrams) / 1000} kg available on today’s vehicle. Review additional gas before assigning more orders.`,
      });
  }
  return {
    branch,
    run: run
      ? {
          id: run.id,
          driverName: run.driver_name,
          vehicle: run.label,
          availableKg: availableGrams / 1000,
        }
      : null,
    queue,
    alerts,
    truncated: orders.length > 50,
    checkedAt: new Date().toISOString(),
    automaticAssignment: false,
  };
}

/** Safe from both the office's automatic poll and existing maintenance worker. Unique incident key prevents duplicate alerts. */
export async function followUpDailyFulfilment(
  tx: SQL,
  user: Actor,
  input: unknown,
) {
  const view = await dailyFulfilment(tx, user, input);
  let created = 0;
  for (const a of view.alerts) {
    const incident = await one(
      tx,
      `INSERT INTO operational_incidents(id,branch_id,severity,category,target,detail,owner_role) VALUES($1,$2,'medium',$3,$4,$5,'manager') ON CONFLICT(category,target) DO NOTHING RETURNING id`,
      [id(), view.branch, a.kind, a.target, a.message],
    );
    if (!incident) continue;
    const recipients = (
      await tx.query(
        "SELECT u.id FROM users u WHERE u.active AND (u.role='owner' OR (u.role='manager' AND u.branch_id=$1)) AND NOT EXISTS(SELECT 1 FROM staff_privilege_overrides p WHERE p.user_id=u.id AND p.privilege='dispatch.manage' AND p.effect='deny')",
        [view.branch],
      )
    ).rows;
    for (const recipient of recipients)
      await notify(
        tx,
        recipient.id,
        "Delivery follow-up",
        a.message,
        a.orderId,
      );
    await audit(tx, user, "daily.followup.created", a.target, "success", {
      incidentId: incident.id,
      kind: a.kind,
      branch: view.branch,
    });
    created++;
  }
  return { ok: true, created, automaticAssignment: false };
}
