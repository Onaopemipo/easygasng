import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { successfulEvidenceIds } from "./helpers/traceability-evidence";
test("MSR29-RTM: all approved requirements, executed acceptance and original production holds stay in coverage", async () => {
  const m = JSON.parse(
    await readFile("docs/traceability/master-search-20261129-rtm.json", "utf8"),
  );
  assert.deepEqual(
    m.requirements.map((r: any) => r.id),
    ["MSR29-01", "MSR29-02", "MSR29-03", "MSR29-04", "MSR29-05"],
  );
  assert.match(m.productionDecision, /NO-GO/);
  for (const r of m.requirements) {
    assert(
      r.implementationFiles.length && r.testFiles.length && r.testIds.length,
    );
    for (const p of [...r.implementationFiles, ...r.testFiles])
      assert((await readFile(p)).length);
    const observed = new Set<string>();
    for (const p of r.evidence)
      for (const id of successfulEvidenceIds(await readFile(p, "utf8"), p))
        observed.add(id);
    if (r.status === "VERIFIED_COMPLETE") {
      for (const id of [...r.testIds, ...r.negativeTests])
        assert(observed.has(id), r.id + " missing successful executed " + id);
      assert.equal(
        m.gates.find((g: any) => g.id === r.acceptanceGate).status,
        "PASS",
      );
    }
    if (r.priority === "P0") assert(r.negativeTests.length);
  }
  assert.equal(m.coverage.total, 5);
  assert.equal(m.coverage.excluded, 0);
});
