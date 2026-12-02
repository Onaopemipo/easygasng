import { z } from "zod";
import { allow, AppError, type Actor } from "./auth";
import type { SQL } from "./db";
import { enforceStaffPrivilege } from "./staff-privileges";
import { deliveryAreaBounds } from "../../../packages/business-rules/src/delivery-pin-area";
/** Scoped read-only checklist. No live-provider, property, or production certification. */
export async function settingsSetup(tx: SQL, user: Actor, input: unknown) {
  const { scope } = z
    .object({ scope: z.string().min(1).max(100) })
    .strict()
    .parse(input);
  allow(user, ["owner", "manager", "finance"], scope);
  enforceStaffPrivilege(user, "settings");
  const branches = (
      await tx.query(
        "SELECT id,name,active FROM branches WHERE ($1::boolean OR id=$2) ORDER BY name,id",
        [user.role === "owner", user.branch_id],
      )
    ).rows,
    branch = branches.find((b) => b.id === scope);
  if (!branch) throw new AppError(404, "Branch not found.");
  const rows = (
      await tx.query("SELECT key,value FROM settings WHERE scope=$1", [scope])
    ).rows,
    value = (key: string) => rows.find((r) => r.key === key)?.value;
  const locations = (
    await tx.query(
      "SELECT l.name,l.city,l.state,l.country,l.coverage,s.value->'mapBounds' AS map_bounds FROM delivery_locations l LEFT JOIN settings s ON s.key='location.'||l.id AND s.scope=l.branch_id WHERE l.branch_id=$1 AND l.active AND l.visible AND NOT l.archived",
      [scope],
    )
  ).rows;
  const totals = (
    await tx.query(
      `SELECT EXISTS(SELECT 1 FROM users WHERE role='driver' AND active AND branch_id=$1) AS driver,EXISTS(SELECT 1 FROM driver_vehicles WHERE active AND lpg_suitable AND capacity_grams>0 AND branch_id=$1) AS vehicle,EXISTS(SELECT 1 FROM gas_stock WHERE branch_id=$1 AND grams-reserved_grams>0) AS stock`,
      [scope],
    )
  ).rows[0];
  const prefix = "/admin/settings?scope=" + encodeURIComponent(scope) + "&q=";
  const check = (
    id: string,
    label: string,
    ready: boolean,
    detail: string,
    href: string,
  ) => ({
    id,
    label,
    status: ready ? "configured" : "needs_attention",
    detail,
    href,
  });
  return {
    branch,
    branches,
    checkedAt: new Date().toISOString(),
    checks: [
      check(
        "gas",
        "Gas price",
        Number.isSafeInteger(value("gas.price_per_kg")) &&
          value("gas.price_per_kg") > 0,
        "Set the selling price per kilogram.",
        prefix + "gas.price_per_kg",
      ),
      check(
        "delivery",
        "Delivery availability & fee",
        branch.active &&
          value("delivery.enabled") === true &&
          Number.isSafeInteger(value("delivery.fee")) &&
          value("delivery.fee") >= 0,
        "Accept deliveries and confirm the flat fee.",
        prefix + "delivery.",
      ),
      check(
        "areas",
        "Delivery areas",
        locations.some(
          (l) => l.coverage?.trim() && deliveryAreaBounds(l as any),
        ),
        "Confirm the areas and map boundaries you actually serve.",
        prefix + "location.",
      ),
      check(
        "hours",
        "Opening hours",
        typeof value("business.hours") === "string" &&
          value("business.hours").trim().length > 0,
        "Keep ordering hours current.",
        prefix + "business.hours",
      ),
      check(
        "driver",
        "Delivery driver",
        !!totals.driver,
        "Use an active driver assigned to this branch.",
        "/admin/staff",
      ),
      check(
        "vehicle",
        "Delivery vehicle",
        !!totals.vehicle,
        "Register the vehicle and its safe gas capacity.",
        "/admin/deliveries?tab=fleet",
      ),
      check(
        "stock",
        "Recorded gas stock",
        !!totals.stock,
        "Record genuine supplier receipts before starting the delivery day.",
        "/admin/inventory",
      ),
      {
        id: "payment",
        label: "Payment setup",
        status: value("payment.gateway")?.enabled ? "test_mode" : "review",
        detail:
          value("payment.cod") === true
            ? "Cash on delivery is enabled. Turn it off below if you require prepayment."
            : "Cash on delivery is off. Verify your prepaid payment options before accepting orders.",
        href: prefix + "payment.",
      },
    ],
    operatingScope:
      "One vehicle can serve the day. Start Day, assign orders and reconcile closing gas in Deliveries.",
  };
}
