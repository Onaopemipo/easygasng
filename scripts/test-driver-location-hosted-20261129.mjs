// Read-only existing demo audit; only this verifier's login/logout sessions are written.
import fs from "node:fs/promises";
import assert from "node:assert/strict";
const base = "https://easygas-client-demo.vercel.app",
  root = "/Users/philipog/Documents/ChatGPT/Easygas Smart Solution";
const credentials = JSON.parse(
  await fs.readFile(root + "/.data/demo-test-logins-20261110.json", "utf8"),
);
const report = {
  status: "RUNNING",
  businessWrites: 0,
  locationWrites: 0,
  observations: [],
  sessionsRevoked: [],
};
let token;
async function api(action, body) {
  if (body !== undefined) assert(["login", "logout"].includes(action));
  const r = await fetch(base + "/api/" + action, {
    method: body === undefined ? "GET" : "POST",
    headers: {
      origin: base,
      "content-type": "application/json",
      "x-easygas-client": "native",
      ...(token ? { authorization: "Bearer " + token } : {}),
    },
    ...(body === undefined ? {} : { body: JSON.stringify(body) }),
    signal: AbortSignal.timeout(45000),
  });
  assert.equal(r.status, 200, action);
  return r.json();
}
try {
  for (const role of ["owner", "driver"]) {
    const a = credentials.accounts.find((x) => x.role === role);
    assert(a);
    try {
      token = (await api("login", { email: a.email, password: a.password }))
        .token;
      assert(token);
      if (role === "owner") {
        const fleet = await api("fleet.summary"),
          day = await api("daily.summary");
        await fs.writeFile(
          ".data/hosted-location-private.json",
          JSON.stringify({ fleet, day }),
          { mode: 0o600 },
        );
        const active = fleet.trips.filter((t) => !t.ended_at);
        const runs = day.runs.filter((r) => r.state === "active");
        report.observations.push({
          id: "DTRACK29-HOST-OFFICE",
          status: "PASS",
          activeTrips: active.length,
          activeTripsWithConsent: active.filter((t) => t.location_consent)
            .length,
          activeTripsWithRecordedLocation: active.filter(
            (t) => t.location?.lastKnown,
          ).length,
          activeDailyRuns: runs.length,
          activeDailyRunsWithConsentedTrip: runs.filter((r) =>
            active.some((t) => t.id === r.trip_id && t.location_consent),
          ).length,
          locationLabels: [...new Set(active.map((t) => t.location?.status))],
        });
      } else {
        const own = await api("driver.location");
        report.observations.push({
          id: "DTRACK29-HOST-DRIVER",
          status: "PASS",
          hasActiveTrip: !!own.trip,
          consented: own.trip?.location_consent ?? null,
          eligibleVehicles: own.vehicles.length,
        });
      }
    } finally {
      if (token) {
        await api("logout", {});
        report.sessionsRevoked.push(role);
        token = undefined;
      }
    }
  }
  report.status = "PASS";
  console.log(JSON.stringify(report, null, 2));
} catch (e) {
  report.status = "FAIL";
  report.error = e.message;
  throw e;
} finally {
  await fs.writeFile(
    "docs/driver-location-test-20261129/hosted-readonly.json",
    JSON.stringify(report, null, 2) + "\n",
  );
}
