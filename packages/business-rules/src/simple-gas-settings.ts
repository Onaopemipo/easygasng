/** Display only: never an authority, feature activation or order-readiness decision. */
const essential = new Set([
  "gas.price_per_kg",
  "gas.quantity_policy",
  "delivery.fee",
  "delivery.enabled",
  "business.hours",
  "payment.cod",
  "payment.gateway",
]);
export const isSimpleGasSetting = (s: { key: string }) =>
  essential.has(s.key) || s.key.startsWith("location.");
export const simpleGasSettings = (settings: any[]) =>
  settings.filter(isSimpleGasSetting);
export function simpleGasGroups(settings: any[]) {
  const groups = [
    ["Gas price & quantities", ["gas.price_per_kg", "gas.quantity_policy"]],
    [
      "Delivery & opening hours",
      ["delivery.fee", "delivery.enabled", "business.hours"],
    ],
    ["Payments", ["payment.gateway", "payment.cod"]],
  ] as const;
  return [
    ...groups.map(([title, keys]) => ({
      id: title,
      title,
      category: "Gas delivery basics",
      advanced: false,
      settings: settings.filter((s) =>
        (keys as readonly string[]).includes(s.key),
      ),
    })),
    {
      id: "areas",
      title: "Delivery areas",
      category: "Gas delivery basics",
      advanced: false,
      settings: settings.filter((s) => s.key.startsWith("location.")),
    },
  ].filter((g) => g.settings.length);
}
