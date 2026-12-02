import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
export async function reviewedDriverSelectionSourceHash(file, incoming) {
  const r = JSON.parse(
    await readFile(
      "docs/driver-selection/reviewed-source-changes.json",
      "utf8",
    ),
  );
  if (!r.files[file] || !/^[a-f0-9]{64}$/.test(incoming)) return incoming;
  assert.equal(
    incoming,
    r.baseline[file],
    file + " driver-selection historical baseline",
  );
  const phases = await Promise.all(
    ["phone-order-payments", "doorstep-refill", "same-visit-orders"].map(
      async (p) =>
        JSON.parse(
          await readFile("docs/" + p + "/reviewed-source-changes.json", "utf8"),
        ),
    ),
  );
  const prior = phases
    .map((p) => p.files[file] ?? p.additions?.[file])
    .find(Boolean);
  assert.equal(
    prior,
    incoming,
    file + " retained published phone/doorstep/visit source",
  );
  return r.files[file];
}
