import { useEffect, useRef, useState } from "react";
import { deliveryAddressKey } from "../business-rules/src/delivery-pin";
import type {
  DeliveryAddressResult,
  DeliveryAddressSuggestion,
} from "../business-rules/src/delivery-address-search";
export type DeliveryAddressLookup = (
  street: string,
  zone: string,
) => Promise<DeliveryAddressResult>;
/** Debounced typed-address lookup; no geolocation/IP input. Ignore stale results and manual overrides. */
export function useDeliveryAddress({
  street,
  zone,
  confirmed,
  disabled,
  lookup,
  onSingle,
}: {
  street: string;
  zone: string;
  confirmed: boolean;
  disabled: boolean;
  lookup?: DeliveryAddressLookup;
  onSingle: (p: DeliveryAddressSuggestion) => void;
}) {
  const key = deliveryAddressKey(street, zone),
    current = useRef(key),
    sequence = useRef(0),
    manual = useRef(""),
    timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  current.current = key;
  const latest = useRef({ lookup, onSingle });
  latest.current = { lookup, onSingle };
  const [suggestions, setSuggestions] = useState<DeliveryAddressSuggestion[]>(
      [],
    ),
    [searching, setSearching] = useState(false),
    [message, setMessage] = useState(""),
    [retry, setRetry] = useState(0);
  const stop = () => {
    sequence.current++;
    clearTimeout(timer.current);
    manual.current = key;
    setSearching(false);
    setSuggestions([]);
    setMessage("");
  };
  useEffect(() => {
    const seq = ++sequence.current;
    setSuggestions([]);
    setMessage("");
    setSearching(false);
    if (
      disabled ||
      confirmed ||
      !latest.current.lookup ||
      street.trim().length < 8 ||
      !zone.trim() ||
      manual.current === key
    )
      return;
    timer.current = setTimeout(() => {
      setSearching(true);
      void latest.current.lookup!(street, zone)
        .then((result) => {
          if (sequence.current !== seq || current.current !== key) return;
          setSuggestions(result.suggestions);
          setMessage(
            result.suggestions.length
              ? "Check the suggested location and confirm the pin below."
              : "We could not find this address. Check the spelling, choose on the map or paste its map link.",
          );
          if (result.suggestions.length === 1)
            latest.current.onSingle(result.suggestions[0]);
        })
        .catch(() => {
          if (sequence.current === seq && current.current === key)
            setMessage(
              "Address lookup is unavailable. Try again, choose on the map or paste a map link.",
            );
        })
        .finally(() => {
          if (sequence.current === seq && current.current === key)
            setSearching(false);
        });
    }, 1200);
    return () => {
      clearTimeout(timer.current);
      sequence.current++;
    };
  }, [key, confirmed, disabled, !!lookup, retry]);
  return {
    suggestions,
    searching,
    message,
    stop,
    search() {
      manual.current = "";
      setRetry((n) => n + 1);
    },
  };
}
