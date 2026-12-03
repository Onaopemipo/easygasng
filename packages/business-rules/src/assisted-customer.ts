import { normaliseCustomerPhone } from "./customer-identity";

/** A lookup identifier is never a recipient phone. Prefer the selected delivery address. */
export function assistedRecipientPhone(
  customer: {
    contact_phone?: string | null;
    addresses?: { phone?: string | null }[];
  },
  query: string,
): string {
  for (const value of [
    customer.addresses?.[0]?.phone,
    customer.contact_phone,
    query,
  ]) {
    const phone = normaliseCustomerPhone(value ?? "");
    if (phone) return phone;
  }
  return "";
}
