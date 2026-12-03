import { vehicleSafetyChangeRequiresPassword } from "../../../packages/business-rules/src/password-confirmation";
import { z } from "zod";
import {
  allow,
  AppError,
  digest,
  id,
  recentVerification,
  type Actor,
} from "./auth";
import { one, type SQL } from "./db";
import { audit } from "./governance";
import { canonicalRequest } from "./business-operation";
import { enforceStaffPrivilege } from "./staff-privileges";

export function canManageVehicles(user: Actor) {
  return (
    user.privilege_overrides?.["vehicles.manage"] !== "deny" &&
    (user.role === "owner" ||
      (["manager", "finance"].includes(user.role) &&
        Boolean(user.branch_id) &&
        user.privilege_overrides?.["vehicles.manage"] === "grant"))
  );
}
const fields = z.object({
  label: z.string().trim().min(3).max(100),
  capacityGrams: z.number().int().positive().max(10000000),
  lpgSuitable: z.boolean(),
  estimatedLitresPer100km: z.number().positive().max(100).nullable().optional(),
  physicalCapacityGrams: z
    .number()
    .int()
    .positive()
    .max(10000000)
    .nullable()
    .optional(),
});
// Include the latest audit identity so a change-and-revert still invalidates old forms.
export async function vehicleEditToken(tx: SQL, vehicle: any, revisionId?: string | null) {
  const revision = revisionId === undefined ? await one(
    tx,
    "SELECT id FROM audit_events WHERE target=$1 AND action IN ('fleet.vehicle.create','fleet.vehicle.update','fleet.vehicle.delete') ORDER BY created_at DESC,id DESC LIMIT 1",
    [vehicle.id],
  ) : {id: revisionId};
  return digest(canonicalRequest({ vehicle, revision: revision?.id ?? null }));
}
export async function vehicleManagement(
  tx: SQL,
  user: Actor,
  action: string,
  input: unknown,
) {
  enforceStaffPrivilege(user, action);
  if (!canManageVehicles(user))
    throw new AppError(
      403,
      "Vehicle management requires administrator access or the Manage vehicles privilege.",
      "FORBIDDEN",
    );
  if (action === "fleet.vehicle.create") {
    const d = fields.extend({ branchId: z.string() }).strict().parse(input);
    if (vehicleSafetyChangeRequiresPassword(null, { lpg_suitable: d.lpgSuitable, capacity_grams: d.capacityGrams, physical_capacity_grams: d.physicalCapacityGrams ?? null })) recentVerification(user);
    allow(user, ["owner", "manager"], d.branchId);
    if (
      !(await one(tx, "SELECT id FROM branches WHERE id=$1 AND active=true", [
        d.branchId,
      ]))
    )
      throw new AppError(400, "Choose an active branch.");
    const vid = id();
    await tx.query(
      "INSERT INTO driver_vehicles(id,branch_id,label,capacity_grams,lpg_suitable,estimated_litres_per_100km,physical_capacity_grams) VALUES($1,$2,$3,$4,$5,$6,$7)",
      [
        vid,
        d.branchId,
        d.label,
        d.capacityGrams,
        d.lpgSuitable,
        d.estimatedLitresPer100km ?? null,
        d.physicalCapacityGrams ?? null,
      ],
    );
    await audit(tx, user, action, vid, "success", { after: d });
    return { id: vid, message: "Vehicle registered." };
  }
  const d = (
    action === "fleet.vehicle.update"
      ? fields.extend({
          vehicleId: z.string().uuid(),
          editToken: z.string().length(64),
          active: z.boolean(),
        })
      : z.object({
          vehicleId: z.string().uuid(),
          editToken: z.string().length(64),
        })
  )
    .strict()
    .parse(input);
  const v = await one(
    tx,
    "SELECT * FROM driver_vehicles WHERE id=$1 FOR UPDATE",
    [d.vehicleId],
  );
  if (!v) throw new AppError(404, "Vehicle not found.");
  allow(user, ["owner", "manager"], v.branch_id);
  if (d.editToken !== (await vehicleEditToken(tx, v)))
    throw new AppError(
      409,
      "This vehicle changed. Close this form and refresh fleet records before trying again.",
      "VEHICLE_CHANGED",
    );
  // Starts, assignments and custody writes lock the same vehicle row. Do not lock
  // trips after it: other workflows lock trip first, which could deadlock.
  const inUse = await one(
    tx,
    `SELECT id FROM driver_trips WHERE vehicle_id=$1 AND (ended_at IS NULL OR EXISTS(SELECT 1 FROM bulk_lpg_loads l WHERE l.trip_id=driver_trips.id AND l.state<>'reconciled') OR EXISTS(SELECT 1 FROM vehicle_product_loads p WHERE p.trip_id=driver_trips.id AND p.state<>'reconciled')) UNION ALL SELECT id FROM daily_delivery_runs WHERE vehicle_id=$1 AND state='active' LIMIT 1`,
    [v.id],
  );
  if (inUse)
    throw new AppError(
      409,
      "This vehicle is in use. Close its delivery day, end the trip and reconcile any remaining gas or products before changing or deleting it.",
      "VEHICLE_IN_USE",
    );
  if (action === "fleet.vehicle.delete") {
    if (!v.active) throw new AppError(409, "This vehicle is already inactive.");
    await tx.query("UPDATE driver_vehicles SET active=false WHERE id=$1", [
      v.id,
    ]);
    await audit(tx, user, action, v.id, "success", {
      before: v,
      after: { ...v, active: false },
      retainedHistory: true,
    });
    return {
      id: v.id,
      message:
        "Vehicle removed from active use. Trip and gas history retained.",
    };
  }
  const u = d as unknown as z.infer<typeof fields> & { active: boolean };
  if (vehicleSafetyChangeRequiresPassword(v as any, { lpg_suitable: u.lpgSuitable, capacity_grams: u.capacityGrams, physical_capacity_grams: u.physicalCapacityGrams ?? null })) recentVerification(user);
  if (
    u.active &&
    !(await one(tx, "SELECT id FROM branches WHERE id=$1 AND active=true", [
      v.branch_id,
    ]))
  )
    throw new AppError(
      409,
      "Activate the vehicle’s branch before restoring the vehicle.",
    );
  await tx.query(
    "UPDATE driver_vehicles SET label=$1,capacity_grams=$2,lpg_suitable=$3,estimated_litres_per_100km=$4,physical_capacity_grams=$5,active=$6 WHERE id=$7",
    [
      u.label,
      u.capacityGrams,
      u.lpgSuitable,
      u.estimatedLitresPer100km ?? null,
      u.physicalCapacityGrams ?? null,
      u.active,
      v.id,
    ],
  );
  await audit(tx, user, action, v.id, "success", {
    before: v,
    after: {
      ...v,
      label: u.label,
      capacity_grams: u.capacityGrams,
      lpg_suitable: u.lpgSuitable,
      estimated_litres_per_100km: u.estimatedLitresPer100km ?? null,
      physical_capacity_grams: u.physicalCapacityGrams ?? null,
      active: u.active,
    },
  });
  return { id: v.id, message: "Vehicle saved." };
}
