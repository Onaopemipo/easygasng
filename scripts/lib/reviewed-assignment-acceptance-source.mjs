import { reviewedDriverLoadSourceHash } from "./reviewed-driver-load-source.mjs";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
export async function reviewedAssignmentAcceptanceSourceHash(file, incoming) {
  const r = JSON.parse(
    await readFile(
      "docs/assignment-acceptance/reviewed-source-changes.json",
      "utf8",
    ),
  );
  const expected = r.files[file] ?? r.mobileFiles[file];
  const baseline = r.baseline[file] ?? r.nativeBaseline[file];
  if (!baseline || !expected || !/^[a-f0-9]{64}$/.test(incoming))
    return reviewedDriverLoadSourceHash(file,incoming);
  assert.equal(
    incoming,
    baseline,
    file + " retained published driver-selection baseline",
  );
  return reviewedDriverLoadSourceHash(file, expected);
}
