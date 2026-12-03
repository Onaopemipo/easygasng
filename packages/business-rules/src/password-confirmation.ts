/** Step-up is separate from sign-in, role/branch authority, approval and audit. */
export type VehicleSafety = {
  lpg_suitable: boolean;
  capacity_grams: number;
  physical_capacity_grams: number | null;
};
export function vehicleSafetyChangeRequiresPassword(before: VehicleSafety | null, next: VehicleSafety) {
  // An unverified registry entry cannot be dispatched until an LPG sign-off.
  if (!before) return next.lpg_suitable;
  return before.lpg_suitable !== next.lpg_suitable ||
    Number(before.capacity_grams) !== Number(next.capacity_grams) ||
    (before.physical_capacity_grams == null ? null : Number(before.physical_capacity_grams)) !==
      (next.physical_capacity_grams == null ? null : Number(next.physical_capacity_grams));
}
export function settingPasswordRequired(definition: {
  key?: string; value_type?: string; additional_verification?: boolean;
}, canonicalOperationKind?: string) {
  if (!definition.additional_verification) return false;
  if (definition.key === 'website.content' && definition.value_type === 'website_content') return false;
  if (definition.key?.startsWith('inventory.operation.') && definition.value_type === 'inventory_operation' && canonicalOperationKind === 'threshold') return false;
  return true; // Unknown, financial, access and safety policies retain their guard.
}
