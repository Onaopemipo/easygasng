import { dispatch } from "@/lib/service";
import { cookies } from "next/headers";
import { actor, AppError } from "@/lib/auth";
import { getDb } from "@/lib/db";
import { protectedCustomerRoutes } from "../../../../packages/business-rules/src/customer-navigation";
import Site from "@/components/site";
import { notFound, redirect } from "next/navigation";
const routes = [
  "gas-order",
  "policies",
  "refund",
  "cancellation",
  "service-terms",
  "warranty",
  "credit-terms",
  "loyalty-terms",
  "services",
  "bookings",
  "combined-checkout",
  "notifications",
  "recurring",
  "purchase-credit",
  "account-settings",
  "support",
  "consumption",
  "forgot-password",
  "reset-password",
  "verify-email",
  "accept-invitation",
  "products",
  "how-it-works",
  "about",
  "business",
  "help",
  "account",
  "login",
  "register",
  "cart",
  "checkout",
  "track",
  "orders",
  "wallet",
  "rewards",
  "schedules",
  "refill",
  "privacy",
  "terms",
  "delivery",
  "contact",
];
export default async function Page({
  params,
}: {
  params: Promise<{ slug: string[] }>;
}) {
  const { slug } = await params;
  if (
    !routes.includes(slug[0]) ||
    slug.length > 2 ||
    (slug.length === 2 && !["products", "services"].includes(slug[0]))
  )
    notFound();
  let initialUser: any = null;
  if (
    [
      ...protectedCustomerRoutes,
      "/track",
      "/checkout",
      "/combined-checkout",
    ].includes("/" + slug[0])
  ) {
    try {
      const u = await actor(
        await getDb(),
        (await cookies()).get("easygas_session")?.value ?? null,
      );
      initialUser = {
        id: u.id,
        name: u.name,
        email: u.email,
        role: u.role,
        branchId: u.branch_id,
      };
    } catch (e) {
      if (e instanceof AppError && e.status === 401)
        redirect("/login?returnTo=" + encodeURIComponent("/" + slug[0]));
      throw e;
    }
  }
  let initialCatalogue: any = null;
  if (["products", "services", "about", "help", "contact", "delivery", "how-it-works", "policies", "privacy", "terms", "refund", "cancellation", "service-terms", "warranty", "credit-terms", "loyalty-terms", "business"].includes(slug[0])) {
    try { initialCatalogue = JSON.parse(JSON.stringify(await dispatch("catalogue", null), (_key, value) => typeof value === "bigint" ? String(value) : value)); } catch { /* Original client retry/error flow remains available. */ }
  }
  return <Site initialUser={initialUser} initialCatalogue={initialCatalogue} />;
}
