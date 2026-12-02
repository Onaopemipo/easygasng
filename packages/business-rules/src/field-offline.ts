import { driverAssignmentSummary } from "./driver-presentation";
/** Saved field notes are reading aids, never work, financial, stock or GPS authority. */
export type FieldRole = "driver" | "technician";
export type FieldIdentity = {
  userId: string;
  role: FieldRole;
  branchId: string;
  name: string;
  verifiedAt: string;
  expiresAt: string;
};
export type FieldNote = {
  id: string;
  reference: string;
  label: string;
  status: string;
  address: string;
  contact: string;
  schedule: string;
  details: string;
  savedAt: string;
};
export const fieldNoteLimit = 200;
const text = (s: unknown, max = 500) =>
  typeof s === "string" ? s.slice(0, max) : "";
export function validFieldIdentity(
  v: any,
  now = Date.now(),
): v is FieldIdentity {
  return (
    !!v &&
    /^[a-f0-9-]{36}$/i.test(v.userId) &&
    ["driver", "technician"].includes(v.role) &&
    typeof v.branchId === "string" &&
    v.branchId.length > 0 &&
    Number.isFinite(Date.parse(v.verifiedAt)) &&
    Number.isFinite(Date.parse(v.expiresAt)) &&
    Date.parse(v.verifiedAt) <= now + 60000 &&
    now < Date.parse(v.expiresAt) &&
    Date.parse(v.expiresAt) > Date.parse(v.verifiedAt)
  );
}
export function projectFieldNote(
  identity: FieldIdentity,
  row: any,
  savedAt: string,
): FieldNote | null {
  const owner = identity.role === "driver" ? row.driver_id : row.technician_id;
  if (
    owner !== identity.userId ||
    row.branch_id !== identity.branchId ||
    typeof row.id !== "string"
  )
    return null;
  const address = row.address ?? {};
  return {
    id: text(row.id, 100),
    reference: text(row.reference, 100),
    label: text(
      row.snapshot?.name ?? row.service ?? row.customer_name ?? address.name,
      200,
    ),
    status: text(row.status, 60),
    address: [text(address.street), text(address.zone, 100)]
      .filter(Boolean)
      .join(", "),
    contact: text(address.phone, 40),
    schedule:
      text(row.starts_at ?? row.delivery_date, 100) +
      (row.delivery_window ? " · " + text(row.delivery_window, 100) : ""),
    details: [
      identity.role === "driver"
        ? driverAssignmentSummary(row).slice(0, 30).join("; ")
        : "",
      text(row.equipment?.concerns, 2000),
      text(row.instructions, 2000),
      text(row.notes, 2000),
    ]
      .filter(Boolean)
      .join("\n")
      .slice(0, 8000),
    savedAt,
  };
}
export function mergeFieldNotes(
  previous: FieldNote[],
  incoming: FieldNote[],
  replace = false,
) {
  const rows = new Map((replace ? [] : previous).map((r) => [r.id, r]));
  for (const r of incoming) rows.set(r.id, r);
  const all = [...rows.values()].sort(
    (a, b) => b.savedAt.localeCompare(a.savedAt) || a.id.localeCompare(b.id),
  );
  return {
    notes: all.slice(0, fieldNoteLimit),
    limited: all.length > fieldNoteLimit,
  };
}
export function fieldDraftSummary(event: any) {
  const input = event.payload?.input ?? event.payload ?? {};
  const labels: Record<string, string> = {
    status: "Recorded status",
    reason: "Reason",
    note: "Note",
    notes: "Notes",
    findings: "Findings",
    observations: "Observations",
    assessment: "Assessment",
    safetyConcerns: "Safety concerns",
    recommendations: "Recommendations",
    description: "Description",
    alt: "Photo description",
    quantity: "Quantity",
    grams: "Gas weight (grams)",
    suppliedGrams: "Gas supplied (grams)",
    actualGrams: "Actual gas (grams)",
    beforeKg: "Opening scale weight (kg)",
    afterKg: "Closing scale weight (kg)",
    meterStart: "Opening meter reading",
    meterEnd: "Closing meter reading",
  };
  const names: Record<string, string> = {
    "driver.complete": "Delivery confirmation draft",
    "dispatch.respond": "Assignment response",
    "delivery.pickup": "Load confirmation draft",
    "delivery.arrived": "Arrival record",
    "delivery.help": "Delivery help request",
    "order.transition": "Delivery progress draft",
    "booking.assessment.save": "Saved assessment findings",
    "booking.assignment.respond": "Service assignment response",
    "booking.transition": "Service progress draft",
    "service.material.usage": "Material usage draft",
    "booking.report": "Service report — online review required",
    "booking.work.start": "Work-start request — online review required",
    "service.photo.upload": "Service photograph",
    "daily.refill.record": "Gas supply draft",
    photo: "Field photograph",
  };
  const forbidden =
    /password|token|secret|session|otp|verification|code|signature|base64|cipher|nonce|card|cvv|account|authorization|operationKey|fingerprint|version|bookingId|orderId|attemptId|technicianId|serviceAction|deliveryAction/i;
  let remaining = 12000;
  const summarize = (value: any, depth = 0): string => {
    if (depth > 4 || remaining <= 0)
      return "More detail retained in the encrypted record";
    if (value === null || value === undefined) return "Not recorded";
    if (typeof value === "boolean") return value ? "Yes" : "No";
    if (typeof value === "string" || typeof value === "number") {
      const out = String(value).slice(0, Math.min(2000, remaining));
      remaining -= out.length;
      return out;
    }
    if (Array.isArray(value))
      return (
        value
          .slice(0, 30)
          .map((v) => summarize(v, depth + 1))
          .join("; ") +
        (value.length > 30
          ? "; Additional items retained in encrypted record"
          : "")
      );
    if (typeof value === "object")
      return Object.entries(value)
        .filter(([k]) => !forbidden.test(k))
        .slice(0, 30)
        .map(
          ([k, v]) =>
            (labels[k] ??
              k.replace(/([a-z])([A-Z])/g, "$1 $2").replaceAll("_", " ")) +
            ": " +
            summarize(v, depth + 1),
        )
        .join(", ");
    return "Saved detail";
  };
  const values = Object.entries(input)
    .filter(([key]) => !forbidden.test(key))
    .slice(0, 50)
    .map(
      ([key, v]) =>
        `${labels[key] ?? key.replace(/([a-z])([A-Z])/g, "$1 $2").replaceAll("_", " ")}: ${summarize(v)}`,
    );
  return {
    action:
      names[
        String(
          event.payload?.serviceAction ??
            event.payload?.deliveryAction ??
            event.kind,
        )
      ] ?? "Saved field request — online review required",
    values,
    photo:
      event.kind === "photo" &&
      event.payload?.consent === true &&
      ["image/jpeg", "image/png", "image/webp"].includes(event.payload?.mime) &&
      typeof event.payload?.base64 === "string" &&
      event.payload.base64.length <= 6000000
        ? `data:${event.payload.mime};base64,${event.payload.base64}`
        : null,
  };
}
export function canResumeFieldDraft(
  event: any,
  identity: FieldIdentity,
  current: any,
) {
  if (
    !validFieldIdentity(identity) ||
    event.userId !== identity.userId ||
    !current ||
    current.branch_id !== identity.branchId ||
    [
      "delivered",
      "completed",
      "cancelled",
      "failed",
      "delivery_failed",
    ].includes(current.status)
  )
    return false;
  if (identity.role === "driver")
    return (
      event.tripId === "order:" + current.id &&
      current.driver_id === identity.userId &&
      event.payload?.attemptId === current.attempt?.id &&
      (event.kind === "photo" ||
        Number(event.payload?.input?.version) ===
          Number(current.tracking_version))
    );
  return (
    event.tripId === "booking:" + current.id &&
    current.technician_id === identity.userId &&
    Number(event.payload?.bookingVersion) === Number(current.version)
  );
}

/** A timeout reports uncertainty; it never confirms a mutation or creates a new operation key. */
export async function fieldReadDeadline<T>(
  pending: Promise<T>,
  milliseconds = 10000,
  onTimeout?: () => void,
): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    return await Promise.race([
      pending,
      new Promise<T>((_resolve, reject) => {
        timer = setTimeout(() => {
          reject(
            Error(
              "Connection timed out. Saved evidence is retained; no success is inferred.",
            ),
          );
          try {
            onTimeout?.();
          } catch {}
        }, milliseconds);
      }),
    ]);
  } finally {
    if (timer) clearTimeout(timer);
  }
}
