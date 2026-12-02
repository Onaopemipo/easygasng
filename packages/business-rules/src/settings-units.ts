import { paymentDecimal, paymentUnits } from "./payment-editor";
const labels: Record<string, string> = {
  spendPerPointKobo: "Eligible spend per point (₦)",
  discountPerPointKobo: "Discount per point (₦)",
  maximumDiscountBps: "Maximum checkout discount (%)",
  fuelKoboPerLitre: "Fuel cost per litre (₦)",
  operatingKoboPerKm: "Other operating cost per kilometre (₦)",
  monthlyBudgetKobo: "Monthly message budget (₦)",
  costCeilingPerMessageKobo: "Cost ceiling per message (₦)",
};
export const settingUnitLabel = (path: string) => labels[path] ?? path;
export const settingHasUnit = (path: string) => Object.hasOwn(labels, path);
export const settingUnitValue = (path: string, value: any) =>
  value == null
    ? "Not configured"
    : path === "maximumDiscountBps"
      ? paymentDecimal(value) + "%"
      : new Intl.NumberFormat("en-NG", {
          style: "currency",
          currency: "NGN",
        }).format(value / 100);
export const settingsInputDecimal = paymentDecimal;
export function settingsInputUnits(
  raw: string,
  percent = false,
  nullable = false,
) {
  return paymentUnits(
    raw,
    0,
    percent ? 10000 : Number.MAX_SAFE_INTEGER,
    nullable,
  );
}
