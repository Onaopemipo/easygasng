import { z } from "zod";
import { AppError, digest } from "./auth";
import { one, type SQL } from "./db";
import {
  deliveryAreaBounds,
  type DeliveryMapArea,
} from "../../../packages/business-rules/src/delivery-pin-area";
import {
  deliveryAddressSuggestions,
  type DeliveryAddressResult,
} from "../../../packages/business-rules/src/delivery-address-search";
const schema = z
  .object({
    street: z.string().trim().min(8).max(240),
    zone: z.string().trim().min(1).max(100),
  })
  .strict();
const cache = new Map<
  string,
  { until: number; result: DeliveryAddressResult }
>();
export async function searchDeliveryAddress(
  db: SQL,
  input: unknown,
  fetcher: typeof fetch = fetch,
): Promise<DeliveryAddressResult> {
  const { street, zone } = schema.parse(input);
  const areas = (
    await db.query(
      `SELECT l.name,l.city,l.state,l.country,s.value->'mapBounds' AS map_bounds FROM delivery_locations l JOIN branches b ON b.id=l.branch_id LEFT JOIN settings s ON s.key='location.'||l.id AND s.scope=l.branch_id WHERE lower(l.name)=lower($1) AND l.active=true AND l.visible=true AND l.archived=false AND b.active=true ORDER BY l.id LIMIT 2`,
      [zone],
    )
  ).rows;
  const area = areas.length === 1 ? areas[0] : null;
  const bounds = area && deliveryAreaBounds(area as DeliveryMapArea);
  if (!bounds)
    throw new AppError(
      400,
      "Choose a supported delivery area with map coverage.",
    );
  const endpoint = new URL(
    process.env.EASYGAS_ADDRESS_SEARCH_URL ?? "https://photon.komoot.io/api/",
  );
  if (endpoint.protocol !== "https:" || endpoint.username || endpoint.password)
    throw new AppError(
      503,
      "Address lookup is unavailable. Use the map or a map link.",
    );
  const key = digest(
      JSON.stringify([endpoint.href, street.toLowerCase(), area, bounds]),
    ),
    saved = cache.get(key);
  if (saved && saved.until > Date.now()) return saved.result;
  // Database-backed application-wide cap applies across all serverless instances; address is never stored here.
  const budget = await one(
    db,
    `INSERT INTO auth_attempts(key,attempts,reset_at) VALUES($1,1,now()+interval '1 minute') ON CONFLICT(key) DO UPDATE SET attempts=CASE WHEN auth_attempts.reset_at<=now() THEN 1 ELSE auth_attempts.attempts+1 END,reset_at=CASE WHEN auth_attempts.reset_at<=now() THEN now()+interval '1 minute' ELSE auth_attempts.reset_at END RETURNING attempts`,
    [digest("delivery-address-search")],
  );
  if (Number(budget?.attempts) > 20)
    throw new AppError(
      429,
      "Address lookup is busy. Try again shortly or choose your delivery pin on the map.",
    );
  endpoint.search = new URLSearchParams({
    q: [street, area.name, area.city, area.country].filter(Boolean).join(", "),
    limit: "8",
    lang: "en",
    bbox: [bounds.west, bounds.south, bounds.east, bounds.north].join(","),
  }).toString();
  try {
    const response = await fetcher(endpoint, {
      signal: AbortSignal.timeout(8000),
      redirect: "error",
      cache: "no-store",
      headers: {
        Accept: "application/json",
        "User-Agent":
          "EasyGas address search (https://easygas-client-demo.vercel.app)",
      },
    });
    if (!response.ok) throw Error("Lookup unavailable");
    // Bound the provider payload without reading an unbounded response into memory.
    const reader = response.body?.getReader();
    if (!reader) throw Error("Missing response");
    let bytes = 0,
      text = "";
    const decoder = new TextDecoder();
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      bytes += value.byteLength;
      if (bytes > 65536) {
        await reader.cancel();
        throw Error("Response too large");
      }
      text += decoder.decode(value, { stream: true });
    }
    const result = {
      suggestions: deliveryAddressSuggestions(
        JSON.parse(text + decoder.decode()),
        area as DeliveryMapArea,
        street,
      ),
      attribution: "© OpenStreetMap contributors · Photon",
    };
    if (cache.size >= 100) cache.delete(cache.keys().next().value!);
    cache.set(key, { until: Date.now() + 300000, result });
    return result;
  } catch {
    throw new AppError(
      503,
      "Address lookup is unavailable. Choose on the map or paste a map link.",
    );
  }
}
