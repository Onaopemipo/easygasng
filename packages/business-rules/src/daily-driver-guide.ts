/** Presentation only. Server ownership, payment, readings and proof remain authoritative. */
export function dailyDriverStep(order: any, decision?: string) {
  if (order.status === "delivered")
    return { key: "done", number: 6, label: "Delivery completed" };
  if (order.status === "assigned")
    return decision === "acknowledged" || order.attempt?.state === "picked_up"
      ? { key: "start", number: 2, label: "Start delivery" }
      : { key: "accept", number: 1, label: "Accept assignment" };
  if (order.status !== "out_for_delivery")
    return { key: "review", number: 0, label: "Contact the office" };
  if (order.attempt?.state !== "arrived")
    return { key: "arrive", number: 3, label: "Confirm arrival" };
  if (Number(order.daily_run?.supplied_grams) <= 0)
    return { key: "weigh", number: 4, label: "Weigh and refill" };
  if (!order.daily_run?.photo_ready)
    return { key: "photo", number: 5, label: "Take the refill photo" };
  return { key: "complete", number: 6, label: "Complete delivery" };
}
