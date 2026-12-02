import { z } from "zod";
import { type SQL } from "./db";
import { type Actor, AppError } from "./auth";
import { navigationAccess } from "./navigation";
import { navigationItems } from "../../../packages/business-rules/src/admin-navigation";

const kinds: Record<string, string> = {
  order: "Order",
  orders: "Order",
  customer: "Customer",
  customers: "Customer",
  cylinder: "Cylinder",
  cylinders: "Cylinder",
  service: "Service",
  services: "Service",
  staff: "Staff",
  product: "Product",
  products: "Product",
};
const escapeLike = (s: string) => s.replace(/[\\%_]/g, "\\$&");
/** Search authority always comes from the current server actor, never URL filters. */
export async function adminSearch(tx: SQL, user: Actor, input: unknown) {
  const d = z
    .object({
      q: z.string().trim().min(2).max(80),
      page: z.coerce.number().int().min(1).max(20).default(1),
    })
    .strict()
    .parse(input);
  const prefix = d.q.match(
    /^(orders?|customers?|cylinders?|services?|products?|staff)\s*:\s*(.*)$/i,
  );
  const kind = prefix ? kinds[prefix[1].toLowerCase()] : null;
  const q = (prefix ? prefix[2] : d.q).trim().replace(/\s+/g, " ");
  if (q.length < 2)
    throw new AppError(
      400,
      "Enter at least two characters after the record type.",
    );
  const access = await navigationAccess(tx, user),
    can = (s: string) => access.allowed.includes(s),
    branch = user.role === "owner" ? null : user.branch_id;
  const compact = q.toLowerCase().replace(/[^a-z0-9]/g, ""),
    digits = q.replace(/\D/g, ""),
    phone =
      /^[+\d\s().-]+$/.test(q) && digits.length >= 4
        ? digits.length >= 10
          ? digits.slice(-10)
          : digits
        : "";
  const params = [
    branch,
    q.toLowerCase(),
    q.split(" ").map((t) => "%" + escapeLike(t) + "%"),
    compact,
    compact ? "%" + escapeLike(compact) + "%" : null,
    phone ? "%" + phone + "%" : null,
    (d.page - 1) * 10,
  ];
  const parts: string[] = [];
  function add(
    type: string,
    module: string,
    source: string,
    id: string,
    label: string,
    detail: string,
    document: string,
    exact: string,
    phones = "''",
    where = "true",
  ) {
    if (!can(module) || (kind && kind !== type)) return;
    const doc = `lower(concat_ws(' ',${document}))`,
      identifier = `regexp_replace(lower(${exact}),'[^a-z0-9]','','g')`;
    parts.push(`SELECT ${id}::text id,${label}::text label,${detail}::text detail,'${type}'::text type,'${module}'::text module,${module === "orders" ? "o" : "r"}.branch_id::text branch_id,
   CASE WHEN lower(${exact})=$2 ${module === "customers" ? "OR lower(r.email)=$2" : ""} OR ($4<>'' AND ${identifier}=$4) THEN 0 WHEN lower(${label})=$2 OR ($6::text IS NOT NULL AND regexp_replace(concat_ws(' ',${phones}),'[^0-9]','','g') LIKE $6) THEN 1 WHEN lower(${label}) LIKE replace(replace(replace($2,'\\','\\\\'),'%','\\%'),'_','\\_')||'%' ESCAPE '\\' THEN 2 ELSE 3 END rank
   FROM ${source} WHERE ${where} AND ($1::text IS NULL OR ${module === "orders" ? "o" : "r"}.branch_id=$1)
   AND (NOT EXISTS(SELECT 1 FROM unnest($3::text[]) term WHERE ${doc} NOT ILIKE term ESCAPE '\\') OR ($5::text IS NOT NULL AND ${identifier} ILIKE $5 ESCAPE '\\') OR ($6::text IS NOT NULL AND regexp_replace(concat_ws(' ',${phones}),'[^0-9]','','g') LIKE $6))`);
  }
  add(
    "Order",
    "orders",
    "orders o LEFT JOIN users u ON u.id=o.customer_id",
    "o.id",
    "o.reference",
    "concat_ws(' · ',replace(o.status,'_',' '),COALESCE(o.address->>'name',u.name))",
    "o.reference,u.name,u.email,u.public_customer_id,u.contact_phone,o.address->>'name',o.address->>'phone',o.address->>'street'",
    "o.reference",
    "u.contact_phone,o.address->>'phone'",
  );
  add(
    "Customer",
    "customers",
    "users r",
    "r.id",
    "r.name",
    "concat_ws(' · ',r.public_customer_id,r.email)",
    "r.name,r.email,r.public_customer_id,r.contact_phone",
    "COALESCE(r.public_customer_id,r.email)",
    "r.contact_phone",
    "r.role IN ('customer','commercial')",
  );
  add(
    "Cylinder",
    "cylinders",
    "cylinders r",
    "r.id",
    "r.serial",
    "replace(r.status,'_',' ')",
    "r.serial,r.status",
    "r.serial",
  );
  add(
    "Service",
    "services",
    "service_catalogue r",
    "r.id",
    "r.name",
    "r.branch_id",
    "r.name,r.id",
    "r.name",
  );
  add(
    "Staff",
    "staff",
    "users r",
    "r.id",
    "r.name",
    "CASE r.role WHEN 'owner' THEN 'Admin' WHEN 'manager' THEN 'Service Manager' ELSE r.role END",
    "r.name,r.email,r.contact_phone,r.role",
    "r.email",
    "r.contact_phone",
    "r.role NOT IN ('customer','commercial')",
  );
  add(
    "Product",
    "products",
    "inventory r JOIN products p ON p.id=r.product_id",
    "p.id",
    "p.name",
    "concat_ws(' · ',p.category,r.branch_id,CASE WHEN p.archived THEN 'Archived' END)",
    "p.id,p.name,p.sku,p.category",
    "COALESCE(p.sku,p.id)",
  );
  const rows = parts.length
    ? (
        await tx.query(
          `SELECT * FROM (${parts.join(" UNION ALL ")}) hits ORDER BY rank,label,id,type,branch_id LIMIT 11 OFFSET $7`,
          params,
        )
      ).rows
    : [];
  const results = rows.slice(0, 10).map(({ rank, module, ...row }: any) => ({
    ...row,
    href:
      module === "orders"
        ? "/admin/orders?orderId=" + encodeURIComponent(row.id)
        : module === "customers"
          ? "/admin/customers?customerId=" + encodeURIComponent(row.id)
          : module === "products"
            ? "/admin/products?productId=" +
              encodeURIComponent(row.id) +
              "&branchId=" +
              encodeURIComponent(row.branch_id)
            : module === "services"
              ? "/admin/services?serviceId=" +
                encodeURIComponent(row.id) +
                "&branchId=" +
                encodeURIComponent(row.branch_id)
              : module === "staff"
                ? "/admin/staff?staffId=" + encodeURIComponent(row.id)
                : "/admin/" +
                  module +
                  "?q=" +
                  encodeURIComponent(row.label) +
                  "&recordId=" +
                  encodeURIComponent(row.id),
  }));
  const aliases: Record<string, string[]> = {
    deliveries: [
      "start day",
      "daily delivery",
      "driver",
      "vehicle",
      "close day",
      "gas load",
    ],
    settings: [
      "gas price",
      "delivery fee",
      "cash on delivery",
      "loyalty",
      "reward points",
      "points",
      "opening hours",
    ],
    inventory: ["stock", "gas stock", "supplier receipt"],
  };
  const settingTargets: Record<string, string> = {
    "gas price": "gas.price_per_kg",
    "delivery fee": "delivery.fee",
    "cash on delivery": "payment.cod",
    loyalty: "loyalty.policy",
    "reward points": "loyalty.policy",
    points: "loyalty.policy",
    "opening hours": "business.hours",
  };
  const shortcuts = kind
    ? []
    : navigationItems
        .filter(
          (n) =>
            can(n.id) &&
            [n.label, ...(aliases[n.id] ?? [])].some((s) =>
              s.toLowerCase().includes(q.toLowerCase()),
            ),
        )
        .slice(0, 5)
        .map((n) => ({
          type: "Page",
          id: n.id,
          label: n.label,
          detail: "Open workspace",
          href:
            n.id === "settings" && settingTargets[q.toLowerCase()]
              ? n.href +
                "?q=" +
                encodeURIComponent(settingTargets[q.toLowerCase()])
              : n.href,
        }));
  return {
    results,
    shortcuts,
    page: d.page,
    mayHaveMore: rows.length > 10,
    query: q,
    generatedAt: new Date().toISOString(),
  };
}
