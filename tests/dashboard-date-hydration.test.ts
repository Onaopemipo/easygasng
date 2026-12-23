import test from "node:test";
import assert from "node:assert/strict";
import {
  dashboardDay,
  dashboardPeriod,
} from "../apps/web/components/admin-overview-period";
import { dashboardDateHost } from "./helpers/dashboard-date-host.mjs";
test("NB23-DAY: the shared seed uses the existing Africa/Lagos day at UTC/year and leap-day boundaries", () => {
  for (const [iso, day] of [
    ["2026-12-31T22:59:59Z", "2026-12-31"],
    ["2026-12-31T23:00:00Z", "2027-01-01"],
    ["2024-02-28T23:00:00Z", "2024-02-29"],
    ["2026-02-28T23:00:00Z", "2026-03-01"],
  ])
    assert.equal(dashboardDay(new Date(iso)), day);
});
test("NB23-PERIOD: month/seven/thirty-day windows preserve inclusive existing reporting dates across month/year/leap boundaries", () => {
  for (const [range, to, from] of [
    ["month", "2026-12-23", "2026-12-01"],
    ["7", "2027-01-03", "2026-12-28"],
    ["30", "2024-03-01", "2024-02-01"],
    ["30", "2026-03-01", "2026-01-31"],
  ])
    assert.deepEqual(dashboardPeriod(range, to), { from, to });
});
test("NB23-SSR-SEED: actual dashboard initial HTML is identical under server/browser clock skew when the serialised day is shared", async () => {
  const host = await dashboardDateHost();
  try {
    const expected = host.render("2026-12-23T01:00:00Z", "2026-12-23");
    for (const clock of [
      "2026-11-14T01:00:00Z",
      "2027-01-01T01:00:00Z",
      "2026-12-22T22:59:59Z",
    ])
      assert.equal(host.render(clock, "2026-12-23"), expected);
    assert.match(expected, /dateTime="2026-12-23"/);
    assert.match(expected, /23 Dec 2026/);
  } finally {
    await host.close();
  }
});
