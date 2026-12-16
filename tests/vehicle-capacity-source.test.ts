import{reviewedFleetSearchSourceHash}from'../scripts/lib/reviewed-fleet-search-20261203-source.mjs';
import test from "node:test";
import assert from "node:assert/strict";
import { readFile, writeFile } from "node:fs/promises";
import { createHash } from "node:crypto";
import { execFileSync } from "node:child_process";
import { reviewedVehicleCapacitySourceHash } from "../scripts/lib/reviewed-vehicle-capacity-source.mjs";
const hash = (b: Uint8Array) => createHash("sha256").update(b).digest("hex");
test("VC03-SOURCE: exact two-file UI scope retains committed predecessor and all prior manifests, unknown incoming hashes are rejected", async () => {
  const m = JSON.parse(
    await readFile(
      "docs/vehicle-capacity-20261203/source-changes.json",
      "utf8",
    ),
  );
  assert.deepEqual(Object.keys(m.sourceFiles).sort(), [
    "apps/web/components/daily-delivery.tsx",
    "apps/web/components/fleet-workspace.tsx",
  ]);
  for (const [f, e] of Object.entries(m.sourceFiles) as [string, any][]) {
    assert.equal(
      hash(execFileSync("git", ["show", m.baseCommit + ":" + f])),
      e.before,
    );
    assert.equal(await reviewedVehicleCapacitySourceHash(f, e.before), await reviewedFleetSearchSourceHash(f,e.after));
    await assert.rejects(
      () => reviewedVehicleCapacitySourceHash(f, "0".repeat(64)),
      /historical baseline/,
    );
  }
  assert.equal(
    await reviewedVehicleCapacitySourceHash("unrelated", "same"),
    "same",
  );
});
test("VC03-TAMPER: unreviewed UI bytes and forged source manifests fail closed, with original files restored", async () => {
  const file = "apps/web/components/daily-delivery.tsx",
    manifest = "docs/vehicle-capacity-20261203/source-changes.json",
    code = await readFile(file),
    bytes = await readFile(manifest),
    m = JSON.parse(bytes.toString());
  try {
    await writeFile(
      file,
      Buffer.concat([code, Buffer.from("\n// synthetic unreviewed edit\n")]),
    );
    await assert.rejects(
      () => reviewedVehicleCapacitySourceHash(file, m.sourceFiles[file].before),
      /(?:unreviewed (vehicle capacity|password confirmation|required-only forms)|unreviewed global colour (?:source|addition))/,
    );
  } finally {
    await writeFile(file, code);
  }
  try {
    await writeFile(manifest, JSON.stringify({ ...m, sourceFiles: {} }));
    await assert.rejects(
      () => reviewedVehicleCapacitySourceHash(file, null),
      /manifest cannot be altered/,
    );
  } finally {
    await writeFile(manifest, bytes);
  }
});
