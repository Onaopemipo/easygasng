import {
  deliveryPinAreaError,
  type DeliveryMapArea,
} from "./delivery-pin-area";
import type { DeliveryPoint } from "./delivery-pin";
export type DeliveryAddressSuggestion = DeliveryPoint & {
  label: string;
  precision: "building" | "street";
};
export type DeliveryAddressResult = {
  suggestions: DeliveryAddressSuggestion[];
  attribution: string;
};
/** Provider results are assistance only. Never substitute area centres or confirm on behalf of a customer. */
export function deliveryAddressSuggestions(
  data: any,
  area: DeliveryMapArea,
  street = "",
): DeliveryAddressSuggestion[] {
  const seen = new Set<string>();
  const requestedNumber = street
    .trim()
    .match(/^(\d+[a-z]?(?:[-/]\d+[a-z]?)?)\b/i)?.[1]
    ?.toLowerCase();
  return (Array.isArray(data?.features) ? data.features : [])
    .slice(0, 12)
    .flatMap((f: any) => {
      const p = f.properties ?? {},
        c = f.geometry?.coordinates;
      if (
        f.geometry?.type !== "Point" ||
        !Array.isArray(c) ||
        p.countrycode?.toLowerCase() !== "ng"
      )
        return [];
      if (
        requestedNumber &&
        p.housenumber &&
        String(p.housenumber).toLowerCase().replace(/\s/g, "") !==
          requestedNumber
      )
        return [];
      if (p.osm_key === "highway" && p.type !== "street") return [];
      if (p.type !== "street" && !p.street && !p.housenumber) return [];
      const point = { latitude: c[1], longitude: c[0] };
      if (deliveryPinAreaError(point, area)) return [];
      const key = point.latitude + "," + point.longitude;
      if (seen.has(key)) return [];
      seen.add(key);
      const label = [
        p.housenumber,
        p.street ?? p.name,
        p.city ?? p.district,
        p.state,
        p.country,
      ]
        .filter((v) => typeof v === "string" && v.trim())
        .join(", ")
        .slice(0, 300);
      if (!label) return [];
      return [
        {
          ...point,
          label,
          precision: p.housenumber
            ? ("building" as const)
            : ("street" as const),
        },
      ];
    })
    .slice(0, 5);
}
