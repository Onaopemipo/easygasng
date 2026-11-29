import test, { after } from "node:test";
import assert from "node:assert/strict";
import { mkdtemp, readFile, writeFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { createRequire } from "node:module";
import { build } from "esbuild";
const req = createRequire(resolve("tests/native-renderer/package.json")),
  React = req("react"),
  { create, act } = req("react-test-renderer");
(globalThis as any).IS_REACT_ACT_ENVIRONMENT = true;
const dir = await mkdtemp(join(tmpdir(), "master-search-ui-"));
after(() => rm(dir, { recursive: true, force: true }));
const host = join(dir, "host.tsx");
await writeFile(
  host,
  `import React from 'react';export default ({children,...p})=><a {...p}>{children}</a>;export const Search=()=>null,X=()=>null;`,
);
await build({
  entryPoints: ["apps/web/components/admin-search.tsx"],
  outfile: join(dir, "search.cjs"),
  bundle: true,
  platform: "node",
  format: "cjs",
  jsx: "automatic",
  loader: { ".css": "empty" },
  plugins: [
    {
      name: "host",
      setup(b) {
        b.onResolve({ filter: /^react(\/.*)?$/ }, (a) => ({
          path: req.resolve(a.path),
          external: true,
        }));
        b.onResolve({ filter: /^(\.\/workspace-link|lucide-react)$/ }, () => ({
          path: host,
        }));
      },
    },
  ],
});
const Search = req(join(dir, "search.cjs")).default;
const delay = () => new Promise((r) => setTimeout(r, 330)),
  response = (results: any[], status = 200) => ({
    ok: status === 200,
    status,
    json: async () => ({ results, shortcuts: [], mayHaveMore: false }),
  });
const person = (label: string) => ({
  type: "Customer",
  id: label,
  label,
  detail: "Customer",
  href: "/admin/customers?customerId=" + label,
});
test("MSR29-ASYNC: real search hides stale/late data, handles error/retry, and clears private results on identity change", async () => {
  const old = { fetch: globalThis.fetch, window: (globalThis as any).window };
  let tree: any;
  const requests: any[] = [];
  (globalThis as any).window = {
    addEventListener() {},
    removeEventListener() {},
  };
  (globalThis as any).fetch = (url: any, options: any) =>
    new Promise((resolve) => requests.push({ url, options, resolve }));
  try {
    await act(async () => {
      tree = create(React.createElement(Search, { identity: "owner:lagos" }));
    });
    const input = () => tree.root.findByProps({ role: "combobox" });
    await act(async () => input().props.onChange({ target: { value: "Ad" } }));
    await act(delay);
    assert.equal(requests.length, 1);
    await act(async () => input().props.onChange({ target: { value: "Ada" } }));
    await act(delay);
    assert.equal(requests.length, 2);
    assert(requests[0].options.signal.aborted);
    await act(async () =>
      requests[0].resolve(response([person("OLD PRIVATE")])),
    );
    assert(!JSON.stringify(tree.toJSON()).includes("OLD PRIVATE"));
    await act(async () => requests[1].resolve(response([person("Ada")])));
    assert(
      tree.root.findAllByType("a").filter((n: any) => n.props.role === "option")
        .length === 1,
    );
    await act(async () => input().props.onChange({ target: { value: "new" } }));
    assert.equal(
      tree.root.findAllByType("a").filter((n: any) => n.props.role === "option")
        .length,
      0,
    );
    await act(delay);
    await act(async () => requests[2].resolve(response([], 429)));
    assert.match(JSON.stringify(tree.toJSON()), /Wait a moment/);
    await act(async () =>
      tree.root
        .findAllByType("button")
        .find((b: any) => b.children.join("") === "Retry search")
        .props.onClick(),
    );
    await act(delay);
    await act(async () => requests[3].resolve(response([person("New")])));
    assert.equal(
      tree.root.findAllByType("a").filter((n: any) => n.props.role === "option")
        .length,
      1,
    );
    await act(async () =>
      tree.update(React.createElement(Search, { identity: "manager:other" })),
    );
    assert.equal(input().props.value, "");
    assert.equal(
      tree.root.findAllByType("a").filter((n: any) => n.props.role === "option")
        .length,
      0,
    );
  } finally {
    if (tree) await act(async () => tree.unmount());
    globalThis.fetch = old.fetch;
    (globalThis as any).window = old.window;
  }
});
test("MSR29-KEYBOARD: combobox arrows/Enter select exact links, Escape closes, clear restores input and command shortcut focuses", async () => {
  const old = { fetch: globalThis.fetch, window: (globalThis as any).window };
  let tree: any,
    opened = "",
    focused = 0;
  const handlers: any = {};
  const inputNode = {
    focus() {
      focused++;
    },
  };
  (globalThis as any).window = {
    addEventListener(k: string, fn: any) {
      handlers[k] = fn;
    },
    removeEventListener(k: string) {
      delete handlers[k];
    },
  };
  (globalThis as any).fetch = async () =>
    response([person("Ada"), person("Bola")]);
  try {
    await act(async () => {
      tree = create(React.createElement(Search, { identity: "owner" }), {
        createNodeMock: (e: any) =>
          e.type === "input"
            ? inputNode
            : e.type === "div" && e.props.className === "ac-global-search"
              ? {
                  contains: () => true,
                  querySelector: (selector: string) => ({
                    click() {
                      const selected = tree.root
                        .findAllByType("a")
                        .filter((n: any) => n.props.role === "option")
                        .find((n: any) => selector.includes(n.props.id));
                      opened = selected.props.href;
                      selected.props.onClick();
                    },
                  }),
                }
              : null,
      });
    });
    const input = () => tree.root.findByProps({ role: "combobox" }),
      region = () => tree.root.findByProps({ className: "ac-global-search" });
    await act(async () =>
      input().props.onChange({ target: { value: "person" } }),
    );
    await act(delay);
    assert.equal(input().props["aria-expanded"], true);
    await act(async () =>
      region().props.onKeyDown({
        key: "ArrowDown",
        target: inputNode,
        preventDefault() {},
      }),
    );
    assert.equal(
      tree.root
        .findAllByType("a")
        .filter((n: any) => n.props.role === "option")[1].props[
        "aria-selected"
      ],
      true,
    );
    await act(async () =>
      region().props.onKeyDown({
        key: "Enter",
        target: inputNode,
        preventDefault() {},
      }),
    );
    assert.equal(opened, "/admin/customers?customerId=Bola");
    assert.equal(input().props["aria-expanded"], false);
    await act(async () => input().props.onFocus());
    await act(async () =>
      region().props.onKeyDown({
        key: "Escape",
        target: inputNode,
        preventDefault() {},
      }),
    );
    assert.equal(input().props["aria-expanded"], false);
    await act(async () =>
      tree.root
        .findByProps({ "aria-label": "Clear workspace search" })
        .props.onClick(),
    );
    assert.equal(input().props.value, "");
    await act(async () =>
      handlers.keydown({ metaKey: true, key: "k", preventDefault() {} }),
    );
    assert.equal(input().props["aria-expanded"], true);
    assert(focused >= 2);
  } finally {
    if (tree) await act(async () => tree.unmount());
    globalThis.fetch = old.fetch;
    (globalThis as any).window = old.window;
  }
});
