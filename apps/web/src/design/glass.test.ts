import { readFileSync } from "node:fs";
import { expect, test } from "vitest";

const tokens = readFileSync(new URL("tokens.css", import.meta.url), "utf8");
const newTokens = tokens.split(":root:has(.new-design)")[1] ?? "";

type Color = readonly number[];
const fromHex = (hex: string): Color => [1, 3, 5].map((start) => Number.parseInt(hex.slice(start, start + 2), 16));

/** From WCAG 2.2, relative luminance. */
function luminance(color: Color) {
  const [red = 0, green = 0, blue = 0] = color.map((value) => (value / 255 <= 0.04045 ? value / 255 / 12.92 : ((value / 255 + 0.055) / 1.055) ** 2.4));
  return 0.2126 * red + 0.7152 * green + 0.0722 * blue;
}

function contrast(first: Color, second: Color) {
  const [light = 0, dark = 0] = [luminance(first), luminance(second)].sort((a, b) => b - a);
  return (light + 0.05) / (dark + 0.05);
}

/** saturate(1.4) from the CSS filter specification. The blur is left out: it only mixes with lighter colors. */
const saturated = ([red = 0, green = 0, blue = 0]: Color): Color =>
  [
    1.3148 * red - 0.286 * green - 0.0288 * blue,
    -0.0852 * red + 1.114 * green - 0.0288 * blue,
    -0.0852 * red - 0.286 * green + 1.3712 * blue,
  ].map((value) => Math.min(255, Math.max(0, value)));

const plates = [...tokens.matchAll(/--(?:rim|well|sauce|food)-[\w-]+: (#\w{6});/g)].map(([, hex = ""]) => fromHex(hex));

/** The lowest contrast for a text on white glass, over every color that a plate can have. */
const worstContrast = (text: Color, white: number) =>
  Math.min(...plates.map((plate) => contrast(text, saturated(plate).map((value) => value * (1 - white) + 255 * white))));

const tokenColor = (name: string) => fromHex(newTokens.match(new RegExp(`--color-${name}: (#\\w{6});`))?.[1] ?? "no color");

test("BR-13-B uträkningen ger 3,6:1 för stödtext på för tunt glas, som i issuen", () => {
  expect(plates.length).toBeGreaterThan(80);
  expect(worstContrast(tokenColor("muted"), 0.72)).toBeCloseTo(3.6, 1);
});

test.each(["ink", "muted", "pine"])("BR-13-B %s på glas över den mörkaste tallriken har minst 4,5:1", (name) => {
  const white = Number(newTokens.match(/--glass-fill: rgb\(255 255 255 \/ ([\d.]+)\);/)?.[1]);
  expect(newTokens).toContain("--glass-filter: blur(20px) saturate(140%);");
  expect(worstContrast(tokenColor(name), white)).toBeGreaterThanOrEqual(4.5);
});

test.each([
  ["ink", "bg", 16.4],
  ["muted", "bg", 6.1],
  ["control", "bg", 3.6],
  ["white", "pine", 12.3],
  ["sage", "sageTint", 6.3],
  ["terracotta", "terracottaTint", 6],
  ["ochre", "ochreTint", 6.6],
  ["mist", "mistTint", 7.3],
])("BR-13-B %s mot %s har kontrasten som Johan godkände, %f:1", (name, background, approved) => {
  expect(contrast(tokenColor(name), tokenColor(background))).toBeCloseTo(approved, 1);
});
