import assert from "node:assert/strict";
import { readFile, readdir } from "node:fs/promises";
import test from "node:test";
import { nativePalettes } from "../packages/design-system/native";
import { themeColours } from "../packages/design-system/colours";

function luminance(hex: string) {
  const channels = hex.match(/\w{2}/g)!.map((channel) => {
    const srgb = parseInt(channel, 16) / 255;
    return srgb <= 0.04045 ? srgb / 12.92 : ((srgb + 0.055) / 1.055) ** 2.4;
  });
  return channels[0] * 0.2126 + channels[1] * 0.7152 + channels[2] * 0.0722;
}

function contrast(a: string, b: string) {
  const pair = [luminance(a), luminance(b)];
  return (Math.max(...pair) + 0.05) / (Math.min(...pair) + 0.05);
}

test("FC-01: native field values and placeholders use the same accessible theme surface", async () => {
  const typography = await readFile("apps/mobile/typography.tsx", "utf8");
  const input = typography.split("function TextInput")[1];
  assert.match(input, /\{\.\.\.props\}\s+placeholderTextColor=\{colors\.placeholder\}/);
  assert.match(input, /style=\{\[\s*style,\s*\{[^}]*backgroundColor: colors\.input,\s*color: colors\.text,/);
  assert.doesNotMatch(input, /readable\(/);

  for (const mode of ["light", "dark"] as const) {
    const colors = nativePalettes[mode];
    for (const foreground of ["text", "placeholder"] as const)
      assert.ok(contrast(colors[foreground], colors.input) >= 4.5, `${mode} ${foreground}`);
    assert.ok(contrast(colors.controlBorder, colors.input) >= 3, `${mode} input boundary`);
  }
});

test("FC-02: mobile screens keep the native input theme and password control", async () => {
  for (const entry of await readdir("apps/mobile", { withFileTypes: true })) {
    if (!entry.isFile() || !entry.name.endsWith(".tsx") || entry.name === "typography.tsx") continue;
    const source = await readFile(`apps/mobile/${entry.name}`, "utf8");
    for (const [, imports] of source.matchAll(/import\s*\{([^}]+)\}\s*from\s*["']react-native["']/g)) {
      assert.doesNotMatch(imports, /\bTextInput\b/, entry.name);
    }
  }
});

test("FC-03: web placeholders have a theme colour and full opacity", async () => {
  const theme = await readFile("apps/web/app/theme.css", "utf8");
  assert.match(theme, /:is\(input, textarea\)::placeholder\s*\{\s*color: var\(--input-placeholder\);\s*opacity: 1;/);
  const generated = await readFile("apps/web/app/colours.generated.css", "utf8");
  assert.equal([...generated.matchAll(/--input-placeholder: var\(--eg-placeholder\);/g)].length, 2);
  for (const mode of ["light", "dark"] as const) {
    const colors = themeColours[mode];
    assert.ok(contrast(colors.placeholder, colors.input) >= 4.5, mode);
  }
});
