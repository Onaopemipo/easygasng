import {reviewedSeamlessSourceHash} from "./reviewed-seamless-source.mjs";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
export async function reviewedDriverLoadSourceHash(file, incoming) {
  const r = JSON.parse(
    await readFile(
      "docs/driver-load-summary/reviewed-source-changes.json",
      "utf8",
    ),
  );
  if (!r.files[file]) return reviewedSeamlessSourceHash(file,incoming);
  assert.equal(
    incoming,
    r.baseline[file],
    file + " driver-load historical baseline",
  );
  return reviewedSeamlessSourceHash(file,r.files[file]);
}
