import test, { after } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { createRequire } from "node:module";
import { execFileSync } from "node:child_process";
import { build } from "esbuild";
import ts from "typescript";
import { nativePalettes } from "../packages/design-system/native";
const req = createRequire(path.resolve("tests/native-renderer/package.json"));
const React = req("react"),
  { create, act } = req("react-test-renderer");
(globalThis as any).IS_REACT_ACT_ENVIRONMENT = true;
const dir = await fs.mkdtemp(
  path.join(os.tmpdir(), "easygas-native-source-remedies-"),
);
after(() => fs.rm(dir, { recursive: true, force: true }));
await fs.writeFile(
  path.join(dir, "hosts.tsx"),
  `import React from 'react';
import {nativePalettes} from ${JSON.stringify(path.resolve("packages/design-system/native.ts"))};
export const useTheme=()=>({colors:nativePalettes[globalThis.__nr22Mode??'light']});
export const useWindowDimensions=()=>globalThis.__nr22Dimensions??{width:390,height:844,scale:3,fontScale:1};
export const View='View',Text='Text',TextInput='TextInput',Pressable='Pressable';
export const StyleSheet={create:x=>x,hairlineWidth:0.5};
export const Path='Path',Circle='Circle',Rect='Rect',Line='Line',Polyline='Polyline',Polygon='Polygon',Ellipse='Ellipse';
export default function Stub(){return null;}`,
);
await build({
  stdin: {
    contents:
      "export {NextButton,NextHeader,NextTabs,customerNextTabs,businessNextTabs} from './apps/mobile/MobileNextUI';",
    resolveDir: process.cwd(),
    loader: "tsx",
  },
  outfile: path.join(dir, "components.cjs"),
  bundle: true,
  platform: "node",
  format: "cjs",
  jsx: "automatic",
  plugins: [
    {
      name: "node-host-only",
      setup(b) {
        b.onResolve({ filter: /^react(\/.*)?$/ }, (a) => ({
          path: req.resolve(a.path),
          external: true,
        }));
        b.onResolve(
          {
            filter:
              /^(react-native|react-native-svg|\.\/(theme|BrandLogo|typography))$/,
          },
          () => ({ path: path.join(dir, "hosts.tsx") }),
        );
      },
    },
  ],
});
const { NextButton, NextHeader, NextTabs, customerNextTabs, businessNextTabs } =
  createRequire(import.meta.url)(path.join(dir, "components.cjs"));
const flat = (s: any): any =>
  Array.isArray(s)
    ? Object.assign({}, ...s.filter(Boolean).map(flat))
    : (s ?? {});
async function render(element: any, run: (tree: any) => Promise<void> | void) {
  let tree: any;
  try {
    await act(async () => {
      tree = create(element);
    });
    await run(tree);
  } finally {
    await act(async () => tree?.unmount());
  }
}
function contrast(f: string, b: string) {
  const l = (h: string) =>
    [1, 3, 5]
      .map((i) => parseInt(h.slice(i, i + 2), 16) / 255)
      .map((v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4))
      .reduce((s, v, i) => s + v * [0.2126, 0.7152, 0.0722][i], 0);
  const x = l(f),
    y = l(b);
  return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05);
}
const pairs: any[] = [];
// These execute the real TSX in a Node host. They do not lay out native glyphs,
// run a mobile app, export a mobile bundle, or certify an installed device.
test("NR22-PRESSED: real enabled primary/secondary rest and pressed labels retain opacity and >=4.5 contrast in both themes", async () => {
  for (const mode of ["light", "dark"] as const)
    for (const secondary of [false, true]) {
      (globalThis as any).__nr22Mode = mode;
      const c = nativePalettes[mode];
      let calls = 0;
      const onPress = () => calls++;
      await render(
        React.createElement(NextButton, {
          label: "Continue",
          onPress,
          secondary,
        }),
        async (tree) => {
          const p = tree.root.findByType("Pressable"),
            text = tree.root.findByType("Text");
          assert.equal(p.props.onPress, onPress);
          assert.equal(p.props.accessibilityRole, "button");
          assert.equal(p.props.accessibilityLabel, "Continue");
          assert.equal(p.props.disabled, false);
          assert.equal(p.props.accessibilityState.disabled, false);
          for (const pressed of [false, true]) {
            const style = p.props.style({ pressed }),
              fg = flat(text.props.style).color;
            assert.equal(
              style.opacity,
              1,
              "Enabled text must not be faded with its container",
            );
            assert.equal(
              style.backgroundColor,
              secondary
                ? pressed
                  ? c.surfaceSecondary
                  : c.surface
                : pressed
                  ? c.actionPressed
                  : c.button,
            );
            if (pressed)
              assert.notEqual(
                style.backgroundColor,
                p.props.style({ pressed: false }).backgroundColor,
                "Pressed feedback must remain visible",
              );
            const ratio = contrast(fg, style.backgroundColor);
            assert.ok(
              ratio >= 4.5,
              `${mode}/${secondary}/${pressed}: ${ratio}`,
            );
            pairs.push({
              mode,
              variant: secondary ? "secondary" : "primary",
              state: pressed ? "pressed" : "rest",
              foreground: fg,
              background: style.backgroundColor,
              ratio: Number(ratio.toFixed(3)),
              target: 4.5,
              status: "PASS",
              deviceVerified: false,
            });
          }
          await act(async () => p.props.onPress());
          assert.equal(calls, 1);
        },
      );
    }
  console.log("NR22-CONTRAST " + JSON.stringify(pairs));
});
test("NR22-DISABLED: disabled and compact controls preserve semantics, dimensions and handler identity without active pressed feedback", async () => {
  for (const mode of ["light", "dark"] as const)
    for (const secondary of [false, true])
      for (const compact of [false, true]) {
        (globalThis as any).__nr22Mode = mode;
        let calls = 0;
        const onPress = () => calls++;
        await render(
          React.createElement(NextButton, {
            label: "Continue",
            onPress,
            secondary,
            compact,
            disabled: true,
          }),
          (tree) => {
            const p = tree.root.findByType("Pressable").props;
            assert.equal(p.onPress, onPress);
            assert.equal(p.disabled, true);
            assert.equal(p.accessibilityState.disabled, true);
            for (const pressed of [false, true]) {
              const s = p.style({ pressed });
              assert.equal(s.opacity, 0.48);
              assert.equal(s.minHeight, 50);
              assert.equal(s.paddingHorizontal, compact ? 18 : 24);
              assert.equal(
                s.backgroundColor,
                secondary
                  ? nativePalettes[mode].surface
                  : nativePalettes[mode].button,
              );
            }
            assert.equal(calls, 0);
          },
        );
      }
});
test("NR22-TABS-STANDARD: customer and business tabs retain order, labels, selected state and navigation at standard text size", async () => {
  (globalThis as any).__nr22Dimensions = {
    width: 390,
    height: 844,
    scale: 3,
    fontScale: 1,
  };
  for (const tabs of [customerNextTabs, businessNextTabs]) {
    const destinations: string[] = [];
    await render(
      React.createElement(NextTabs, {
        tabs,
        active: "more",
        onNavigate: (s: string) => destinations.push(s),
      }),
      async (tree) => {
        const root = tree.root.findAllByType("View")[0];
        assert.equal(root.props.style.flexWrap, "nowrap");
        assert.equal(root.props.style.flexShrink, 0);
        const buttons = tree.root.findAllByType("Pressable");
        assert.equal(buttons.length, tabs.length);
        for (let i = 0; i < tabs.length; i++) {
          const p = buttons[i].props,
            s = p.style({ pressed: false });
          assert.equal(p.accessibilityRole, "tab");
          assert.equal(p.accessibilityLabel, tabs[i].label);
          assert.equal(
            p.accessibilityState.selected,
            tabs[i].screen === "more",
          );
          assert.equal(s.flexBasis, 0);
          assert.equal(s.flexGrow, 1);
          await act(async () => p.onPress());
        }
        assert.deepEqual(
          destinations,
          tabs.map((t: any) => t.screen),
        );
      },
    );
  }
});
test("NR22-TABS-MAXIMUM: actual labels retain unrestricted scaling and wrapping with two-column intrinsic-height rows at enlarged text sizes", async () => {
  for (const mode of ["light", "dark"])
    for (const width of [320, 390, 768])
      for (const fontScale of [1.5, 2, 3.2])
        for (const tabs of [customerNextTabs, businessNextTabs]) {
          (globalThis as any).__nr22Mode = mode;
          (globalThis as any).__nr22Dimensions = {
            width,
            height: 844,
            scale: 3,
            fontScale,
          };
          await render(
            React.createElement(NextTabs, {
              tabs,
              active: "more",
              onNavigate: () => {},
            }),
            (tree) => {
              const root = tree.root.findAllByType("View")[0];
              assert.equal(root.props.style.flexWrap, "wrap");
              assert.equal(root.props.style.flexShrink, 0);
              assert.equal(root.props.style.height, undefined);
              assert.equal(root.props.style.maxHeight, undefined);
              const buttons = tree.root.findAllByType("Pressable");
              for (let i = 0; i < buttons.length; i++) {
                const style = buttons[i].props.style({ pressed: false });
                assert.equal(style.flexBasis, "45%");
                assert.equal(style.minWidth, 0);
                assert.equal(style.height, undefined);
                assert.equal(style.maxHeight, undefined);
                assert.ok(style.minHeight >= 44);
                const label = buttons[i].findByType("Text");
                assert.equal(label.props.children, tabs[i].label);
                assert.equal(label.props.allowFontScaling, true);
                assert.equal(label.props.numberOfLines, undefined);
                assert.equal(label.props.maxFontSizeMultiplier, undefined);
                assert.notEqual(label.props.adjustsFontSizeToFit, true);
                assert.equal(flat(label.props.style).textAlign, "center");
                assert.equal(flat(label.props.style).alignSelf, "stretch");
              }
            },
          );
        }
});
test("NR22-HEADER: My Account and longer titles wrap without truncation, shrinking controls or changing back/work callbacks", async () => {
  for (const title of ["My Account", "My Account and privacy preferences"]) {
    let back = 0,
      work = 0;
    const onBack = () => back++,
      onWork = () => work++;
    await render(
      React.createElement(NextHeader, { title, onBack, onWork }),
      async (tree) => {
        const root = tree.root.findAllByType("View")[0];
        assert.equal(root.props.style.flexShrink, 0);
        assert.equal(root.props.style.height, undefined);
        const text = tree.root
          .findAllByType("Text")
          .find((n: any) => n.props.children === title);
        assert(text);
        assert.equal(text.props.allowFontScaling, true);
        assert.equal(text.props.numberOfLines, undefined);
        assert.equal(text.props.maxFontSizeMultiplier, undefined);
        assert.equal(flat(text.props.style).minWidth, 0);
        assert.equal(flat(text.props.style).flex, 1);
        const buttons = tree.root.findAllByType("Pressable");
        assert.deepEqual(
          buttons.map((n: any) => n.props.accessibilityLabel),
          ["Back", "More workspaces"],
        );
        for (const button of buttons) {
          const style = flat(button.props.style);
          assert.equal(style.flexShrink, 0);
          assert.ok(style.minWidth >= 44);
          assert.ok(style.minHeight >= 44);
          await act(async () => button.props.onPress());
        }
        assert.equal(back, 1);
        assert.equal(work, 1);
      },
    );
  }
});
const file = "apps/mobile/MobileNextUI.tsx",
  base = "66fc1ca19f7f73639845014eb32c221f80db8ec4";
function businessContract(source: string) {
  const ast = ts.createSourceFile(
      file,
      source,
      ts.ScriptTarget.Latest,
      true,
      ts.ScriptKind.TSX,
    ),
    events: string[] = [],
    calls: string[] = [];
  function visit(n: ts.Node) {
    if (ts.isJsxAttribute(n) && /^on[A-Z]/.test(n.name.getText(ast)))
      events.push(n.getText(ast));
    if (
      ts.isCallExpression(n) &&
      /^(api|request|fetch|navigate|setScreen|setToken|SecureStore\.(?:get|set|delete)ItemAsync)$/.test(
        n.expression.getText(ast),
      )
    )
      calls.push(n.getText(ast));
    ts.forEachChild(n, visit);
  }
  visit(ast);
  return { events, calls };
}
test("NR22-BOUNDARY: only the explicitly approved native button/header/tab styles and dimension hook change; business callbacks and canonical palette are exact", async () => {
  const before = execFileSync("git", ["show", base + ":" + file], {
      encoding: "utf8",
    }),
    current = await fs.readFile(file, "utf8");
  assert.deepEqual(businessContract(current), businessContract(before));
  function outside(source: string) {
    const ast = ts.createSourceFile(
      file,
      source,
      ts.ScriptTarget.Latest,
      true,
      ts.ScriptKind.TSX,
    );
    let result = source;
    const ranges = ast.statements
      .filter(
        (n) =>
          ts.isFunctionDeclaration(n) &&
          ["NextButton", "NextHeader", "NextTabs"].includes(n.name?.text ?? ""),
      )
      .map((n) => [n.getFullStart(), n.end]);
    for (const [a, b] of ranges.reverse())
      result = result.slice(0, a) + result.slice(b);
    return result
      .replace("  useWindowDimensions,\n", "")
      .replace("    flexShrink: 0,\n", "");
  }
  assert.equal(outside(current), outside(before));
  for (const p of [
    "packages/design-system/colours.ts",
    "packages/design-system/native.ts",
    "apps/mobile/theme.tsx",
    "apps/mobile/App.tsx",
    "apps/mobile/AccountHub.tsx",
    ".github/workflows/release-validation.yml",
  ])
    assert.equal(
      await fs.readFile(p, "utf8"),
      execFileSync("git", ["show", base + ":" + p], { encoding: "utf8" }),
      p,
    );
});
