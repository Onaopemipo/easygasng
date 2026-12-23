// Executes the actual dashboard's initial React render with visual/dependency hosts.
// This is a web source regression, never an app/native bundle or device result.
import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { createRequire } from "node:module";
import { build } from "esbuild";
export async function dashboardDateHost() {
  const req = createRequire(path.resolve("apps/web/package.json")),
    React = req("react"),
    { renderToString } = req("react-dom/server"),
    dir = await fs.mkdtemp(path.join(os.tmpdir(), "easygas-dashboard-date-"));
  const visual = new Set([
    "./ui",
    "./workspace-link",
    "./record-table",
    "./aurora-chart",
    "./related-record-details",
  ]);
  const hosts = `import React from "react";export const api=()=>Promise.reject(Error('No business request in render fixture'));export const money=v=>String(v);export const Loading=()=>React.createElement('span',{role:'status'},'Loading');export const Notice=({message})=>React.createElement('span',null,message);export const RecordTable=({children})=>React.createElement('table',null,children);export const AuroraChart=({children})=>React.createElement('div',null,children);export const RelatedOrderButton=({children})=>React.createElement('button',null,children);export const RelatedCustomerButton=RelatedOrderButton;export default function Link({children,href,...props}){return React.createElement('a',{href,...props},children)}`;
  await build({
    entryPoints: [path.resolve("apps/web/components/admin-overview.tsx")],
    outfile: path.join(dir, "overview.cjs"),
    bundle: true,
    platform: "node",
    format: "cjs",
    jsx: "automatic",
    plugins: [
      {
        name: "date-render-hosts",
        setup(b) {
          b.onResolve({ filter: /^react(\/.*)?$/ }, (a) => ({
            path: req.resolve(a.path),
            external: true,
          }));
          b.onResolve({ filter: /^\.\// }, (a) =>
            visual.has(a.path) && a.importer.endsWith("/admin-overview.tsx")
              ? { path: a.path, namespace: "date-visual-host" }
              : null,
          );
          b.onLoad({ filter: /.*/, namespace: "date-visual-host" }, () => ({
            contents: hosts,
            loader: "js",
          }));
        },
      },
    ],
  });
  const Overview = createRequire(import.meta.url)(
      path.join(dir, "overview.cjs"),
    ).default,
    ActualDate = globalThis.Date;
  return {
    render(iso, initialToday) {
      const epoch = ActualDate.parse(iso);
      class ClockDate extends ActualDate {
        constructor(...args) {
          super(...(args.length ? args : [epoch]));
        }
        static now() {
          return epoch;
        }
      }
      try {
        globalThis.Date = ClockDate;
        return renderToString(
          React.createElement(Overview, {
            user: {
              id: "date-seed-qa",
              role: "owner",
              branchId: null,
              name: "Date QA",
            },
            initialToday,
          }),
        );
      } finally {
        globalThis.Date = ActualDate;
      }
    },
    close: () => fs.rm(dir, { recursive: true, force: true }),
  };
}
