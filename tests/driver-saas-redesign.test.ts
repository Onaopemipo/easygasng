import {reviewedCurrentSourceHash} from "../scripts/lib/reviewed-current-source.mjs";
import { reviewedBlockerSourceHash } from "../scripts/lib/reviewed-blocker-source.mjs";
import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { createHash } from "node:crypto";
import {
  driverMetric,
  driverInitials,
  driverContactLabel,
  driverNextAssignment,
  driverNextAction,
  driverAssignmentSummary,
} from "../packages/business-rules/src/driver-presentation";
import { fixture } from "./helpers/order-tracking-fixture";

test("DRVS-DATA: counts distinguish authoritative zero from missing, malformed or stale data", () => {
  assert.equal(driverMetric(0), "0");
  assert.equal(driverMetric(21), "21");
  for (const n of [
    undefined,
    null,
    "0",
    NaN,
    Infinity,
    -1,
    1.5,
    Number.MAX_SAFE_INTEGER + 1,
  ])
    assert.equal(driverMetric(n), "Unavailable");
  assert.equal(driverMetric(21, false), "Unavailable");
  assert.equal(driverInitials("  Adé   Olú  "), "AO");
  assert.equal(driverInitials(null), "D");
});
test("DRVS-CONTACT: foreground freshness cannot imply availability, GPS or trip consent", () => {
  const now = Date.parse("2026-11-18T12:00:00Z");
  assert.equal(driverContactLabel(null, now), "Foreground contact unknown");
  assert.equal(
    driverContactLabel("not-a-date", now),
    "Foreground contact unknown",
  );
  assert.equal(
    driverContactLabel("2026-11-18T12:00:01Z", now),
    "Foreground contact unknown",
  );
  assert.equal(
    driverContactLabel("2026-11-18T11:58:30Z", now),
    "Stale foreground contact",
  );
  assert.equal(
    driverContactLabel("2026-11-18T11:59:00Z", now),
    "Recent foreground contact",
  );
});
test("DRVS-NEXT: the next card only selects current assigned attempts, prioritises active handover and never mutates the source", () => {
  const row = (id: string, status = "assigned", state = "assigned") => ({
    id,
    status,
    attempt: { state },
    delivery_date: "2026-11-20",
  });
  const rows = [
    row("z"),
    row("rejected"),
    row("closed", "delivered", "delivered"),
    row("picked", "assigned", "picked_up"),
    row("road", "out_for_delivery", "picked_up"),
    row("arrival", "out_for_delivery", "arrived"),
  ];
  assert.deepEqual(
    driverAssignmentSummary({ gas_lines: [{ grams: null }, { grams: "" }] }),
    ["Gas quantity unavailable", "Gas quantity unavailable"],
  );
  const before = JSON.stringify(rows),
    responses = [{ order_id: "rejected", decision: "rejected" }];
  assert.equal(driverNextAssignment(rows, responses)?.id, "arrival");
  assert.equal(JSON.stringify(rows), before);
  assert.equal(
    driverNextAssignment([
      row("closed", "delivered", "delivered"),
      row("bad", "assigned", "failed"),
    ]),
    null,
  );
  assert.equal(driverNextAction(row("new")), "Accept order");
  assert.equal(
    driverNextAction(row("ack"), "acknowledged"),
    "Start delivery",
  );
  assert.equal(
    driverNextAction(row("arrival", "out_for_delivery", "arrived")),
    "Record supply and photo",
  );
  assert.deepEqual(
    driverAssignmentSummary({
      items: [{ name: "Hose", quantity: 2 }],
      gas_lines: [{ grams: 6000, capacity_grams: 12500 }],
    }),
    ["2 × Hose", "6 kg gas · 12.5 kg cylinder"],
  );
});
test("DRVS-SCOPE: current attempt removal and branch revocation stay authoritative, and history never gains customer contacts", async () => {
  const f = await fixture();
  try {
    const o = await f.assigned();
    await f.call("driver", "driver.restrict");
    assert.equal(
      (await f.call("driver", "orders", { active: "1" }))[0].id,
      o.id,
    );
    const history = await f.call("driver", "driver.history");
    assert.equal(history.total, 0);
    await f.db.query("UPDATE orders SET driver_id=$1 WHERE id=$2", [
      f.actors.owner.id,
      o.id,
    ]);
    assert.deepEqual(
      await f.call("driver", "orders", { active: "1", id: o.id }),
      [],
    );
    await assert.rejects(
      () =>
        f.call("driver", "driver.history", {
          customerId: f.actors.customer.id,
        }),
      /Unrecognized/,
    );
    await f.db.query("UPDATE branches SET active=false WHERE id='lagos'");
    await assert.rejects(() => f.call("driver", "driver.snapshot"), /branch/);
    await assert.rejects(() => f.call("driver", "driver.history"), /branch/);
  } finally {
    await f.db.close?.();
  }
});
test("DRVS-PRESERVED: historical business baselines retain explicitly reviewed notification and technician continuations", async () => {
  const rows = JSON.parse(
    await readFile(
      "docs/driver-saas-redesign/protected-business-sources.json",
      "utf8",
    ),
  );
  const notificationCorrection = JSON.parse(await readFile(
    "docs/traceability/assignment-notifications-reviewed-hashes.json", "utf8",
  ));
  assert.deepEqual(Object.keys(notificationCorrection.files).sort(), [
    "apps/web/components/admin.tsx", "apps/web/lib/driver-operations.ts", "apps/web/lib/order-tracking.ts",
  ]);
  const technicianContinuation = JSON.parse(await readFile("docs/technician-saas-redesign/reviewed-source-changes.json", "utf8"));
  assert.deepEqual(Object.keys(technicianContinuation.files).sort(), ["apps/mobile/TechnicianScreens.tsx", "apps/mobile/TechnicianWorkspace.tsx", "apps/mobile/technician/app.config.js", "apps/web/components/admin.tsx", "apps/web/components/professional-services.tsx", "apps/web/lib/professional-services.ts", "apps/web/lib/technician-mobile.ts"]);
  const serviceContinuation=JSON.parse(await readFile("docs/customer-service-bookings/reviewed-source-changes.json","utf8"));
  assert.deepEqual(Object.keys(serviceContinuation.files).sort(),["apps/web/components/professional-services.tsx","apps/web/lib/professional-services.ts"]);
  for(const [file,hash] of Object.entries(serviceContinuation.baseline)) assert.equal(hash,technicianContinuation.files[file],file);
  const lpgContinuation=JSON.parse(await readFile("docs/driver-lpg-workflow/reviewed-source-changes.json","utf8"));
  assert.deepEqual(Object.keys(lpgContinuation.files).sort(),["apps/web/components/admin.tsx","apps/web/lib/operations.ts","apps/web/lib/order-tracking.ts"]);
  const auditContinuations = JSON.parse(await readFile("docs/audit-remediation/reviewed-prior-continuations.json", "utf8"));
  const nativeContinuation=JSON.parse(await readFile("docs/native-workflows/reviewed-source-changes.json","utf8"));
  assert.equal(nativeContinuation.baseline["apps/mobile/App.tsx"],rows["apps/mobile/App.tsx"]);
  const settingsContinuation=JSON.parse(await readFile("docs/settings-modal/reviewed-source-changes.json","utf8"));
  assert.deepEqual(Object.keys(settingsContinuation.files).sort(), ["apps/web/app/globals.css", "apps/web/components/admin.tsx", "apps/web/components/payment-gateway-policy.tsx", "apps/web/components/rewards-policy-fields.tsx", "apps/web/components/ui.tsx", "apps/web/lib/staff.ts"]);
  assert.equal(settingsContinuation.baseline["apps/web/components/admin.tsx"], auditContinuations.files["apps/web/components/admin.tsx"] ?? lpgContinuation.files["apps/web/components/admin.tsx"]);

  const walletContinuation=JSON.parse(await readFile("docs/wallet-payments/reviewed-source-changes.json","utf8"));
  assert.deepEqual(Object.keys(walletContinuation.files).sort(), ["apps/web/app/globals.css", "apps/web/components/payment-gateway-policy.tsx"]);
  for(const [file,hash] of Object.entries(walletContinuation.baseline))assert.equal(hash,settingsContinuation.files[file],file);
  const categoryContinuation=JSON.parse(await readFile("docs/settings-categories/reviewed-source-changes.json","utf8"));
  assert.deepEqual(Object.keys(categoryContinuation.files).sort(),["apps/web/app/globals.css","apps/web/components/admin.tsx"]);
  for(const [file,hash] of Object.entries(categoryContinuation.baseline))assert.equal(hash,walletContinuation.files[file] ?? settingsContinuation.files[file],file);
  const adminSettingsContinuation=JSON.parse(await readFile("docs/admin-settings-audit/reviewed-source-changes.json","utf8"));
  assert.deepEqual(Object.keys(adminSettingsContinuation.files),["apps/web/components/admin.tsx"]);
  assert.equal(adminSettingsContinuation.baseline["apps/web/components/admin.tsx"],categoryContinuation.files["apps/web/components/admin.tsx"]);
  const settingsAcceptance=JSON.parse(await readFile("docs/admin-settings-acceptance/reviewed-source-changes.json","utf8"));
  assert.equal(settingsAcceptance.baseline["apps/web/components/admin.tsx"],adminSettingsContinuation.files["apps/web/components/admin.tsx"]);
  const nativeLogo=JSON.parse(await readFile("docs/mobile-transparent-logo/reviewed-source-changes.json","utf8"));
  const nativeText=JSON.parse(await readFile("docs/mobile-orders-text-fix/reviewed-source-changes.json","utf8"));
  const authority=JSON.parse(await readFile("docs/native-order-authority/reviewed-source-changes.json","utf8"));
  const device=JSON.parse(await readFile("docs/mobile-device-acceptance/reviewed-source-changes.json","utf8"));
  for (const [file, hash] of Object.entries(rows)) {
    if (notificationCorrection.files[file])
      assert.equal(notificationCorrection.baseline[file], hash, file);
    if (technicianContinuation.files[file])
      assert.equal(technicianContinuation.baseline[file], notificationCorrection.files[file] ?? hash, file);
    if(lpgContinuation.files[file]) assert.equal(lpgContinuation.baseline[file],technicianContinuation.files[file] ?? notificationCorrection.files[file] ?? hash,file);
    assert.equal(
      createHash("sha256")
        .update(await readFile(file))
        .digest("hex"),
      await reviewedCurrentSourceHash(file, await reviewedBlockerSourceHash(file, device.files[file] ?? authority.files[file] ?? nativeText.files[file] ?? nativeLogo.files[file] ?? settingsAcceptance.files[file] ?? adminSettingsContinuation.files[file] ?? categoryContinuation.files[file] ?? walletContinuation.files[file] ?? settingsContinuation.files[file] ?? nativeContinuation.files[file] ?? auditContinuations.files[file] ?? lpgContinuation.files[file] ?? serviceContinuation.files[file] ?? technicianContinuation.files[file] ?? notificationCorrection.files[file] ?? hash)),
      file,
    );
  }
  for (const [file, hash] of Object.entries(notificationCorrection.files))
    assert.equal(createHash("sha256").update(await readFile(file)).digest("hex"), await reviewedCurrentSourceHash(file, await reviewedBlockerSourceHash(file, device.files[file] ?? authority.files[file] ?? nativeText.files[file] ?? nativeLogo.files[file] ?? settingsAcceptance.files[file] ?? adminSettingsContinuation.files[file] ?? categoryContinuation.files[file] ?? walletContinuation.files[file] ?? settingsContinuation.files[file] ?? auditContinuations.files[file] ?? lpgContinuation.files[file] ?? serviceContinuation.files[file] ?? technicianContinuation.files[file] ?? hash)), file);
  for (const [file, hash] of Object.entries(technicianContinuation.files))
    assert.equal(createHash("sha256").update(await readFile(file)).digest("hex"), await reviewedCurrentSourceHash(file, await reviewedBlockerSourceHash(file, device.files[file] ?? authority.files[file] ?? nativeText.files[file] ?? nativeLogo.files[file] ?? settingsAcceptance.files[file] ?? adminSettingsContinuation.files[file] ?? categoryContinuation.files[file] ?? walletContinuation.files[file] ?? settingsContinuation.files[file] ?? auditContinuations.files[file] ?? lpgContinuation.files[file] ?? serviceContinuation.files[file] ?? hash)), file);
});

