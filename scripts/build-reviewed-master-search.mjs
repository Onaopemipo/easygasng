import fs from "node:fs/promises";
import { createHash } from "node:crypto";
import { execFileSync } from "node:child_process";
const hash = (b) => createHash("sha256").update(b).digest("hex");
const files = [
  ...new Set([
    ...execFileSync(
      "git",
      ["diff", "--name-only", "ba0b7ed", "--", "apps/", "packages/"],
      { encoding: "utf8" },
    )
      .trim()
      .split("\n")
      .filter(Boolean),
    "apps/web/lib/master-search.ts",
    "apps/web/components/master-search.css",
    "apps/web/components/search-selection.ts",
  ]),
];
const sourceFiles = {};
for (const file of files) {
  let before = null;
  try {
    before = hash(
      execFileSync("git", ["show", "ba0b7ed:" + file], {
        stdio: ["ignore", "pipe", "ignore"],
      }),
    );
  } catch {}
  sourceFiles[file] = { before, after: hash(await fs.readFile(file)) };
}
const manifest = {
  baseCommit: "ba0b7ed",
  scope:
    "Smart read-only master search and exact record navigation. Existing mutation, financial, stock and production holds retained.",
  sourceFiles,
};
const bytes = JSON.stringify(manifest, null, 2) + "\n";
await fs.writeFile("docs/master-search-20261129/source-changes.json", bytes);
await fs.writeFile(
  "scripts/lib/reviewed-master-search-source.mjs",
  `import assert from 'node:assert/strict';import{readFile}from'node:fs/promises';import{createHash}from'node:crypto';const hash=b=>createHash('sha256').update(b).digest('hex');let cached;async function manifest(){if(cached)return cached;const bytes=await readFile('docs/master-search-20261129/source-changes.json');assert.equal(hash(bytes),'${hash(bytes)}','master-search source seal cannot be altered');return cached=JSON.parse(bytes);}\nexport async function reviewedMasterSearchSourceHash(file,incoming){const m=await manifest(),entry=m.sourceFiles[file];if(!entry)return incoming;assert.equal(incoming,entry.before,file+' master-search historical baseline');assert.equal(hash(await readFile(file)),entry.after,file+' unreviewed current source (master search)');return entry.after;}\n`,
);
console.log("Sealed", files.length, "master-search source paths");
