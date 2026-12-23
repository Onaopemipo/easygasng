/** Shared initial calendar day for dashboard SSR; no API or monetary calculation. */
export function dashboardDay(now: Date = new Date()): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Africa/Lagos",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(now);
}
/** Existing inclusive dashboard period rules, with an explicit render day. */
export function dashboardPeriod(range: string, end: string) {
  const start = new Date(end + "T00:00:00Z");
  if (range === "month") start.setUTCDate(1);
  else start.setUTCDate(start.getUTCDate() - (range === "7" ? 6 : 29));
  return { from: start.toISOString().slice(0, 10), to: end };
}
