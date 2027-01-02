import { readFileSync } from "node:fs";
import { describe, expect, test } from "vitest";

const tokens = readFileSync(new URL("tokens.css", import.meta.url), "utf8");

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

/** saturate(1.4) from the CSS filter specification. The blur is left out: it only mixes with colors that give more contrast. */
const saturated = ([red = 0, green = 0, blue = 0]: Color): Color =>
  [
    1.3148 * red - 0.286 * green - 0.0288 * blue,
    -0.0852 * red + 1.114 * green - 0.0288 * blue,
    -0.0852 * red - 0.286 * green + 1.3712 * blue,
  ].map((value) => Math.min(255, Math.max(0, value)));

/** The dark mode is the last part of the file, and has the rest from the light one. */
const [light = "", dark = ""] = tokens.split(':root[data-look="dark"]');
const modes = { light, dark };
type Mode = keyof typeof modes;

const plates = [...light.matchAll(/--(?:rim|well|sauce|food)-[\w-]+: (#\w{6});/g)].map(([, hex = ""]) => fromHex(hex));
const tokenColor = (name: string, mode: Mode = "light") => fromHex(modes[mode].match(new RegExp(`--color-${name}: (#\\w{6});`))?.[1] ?? "no color");

interface Glass {
  readonly color: Color;
  readonly fill: number;
}
function glassIn(mode: Mode): Glass {
  const [red = 0, green = 0, blue = 0, fill = 0] = (modes[mode].match(/--glass-fill: rgb\(([^)]+)\);/)?.[1] ?? "").split(/[ /]+/u).map(Number);
  return { color: [red, green, blue], fill };
}
/** What a glass surface looks like above every color that a plate can have. */
const glassOverPlates = ({ color, fill }: Glass) => plates.map((plate) => saturated(plate).map((value, index) => value * (1 - fill) + (color[index] ?? 0) * fill));
const worstContrast = (text: Color, glass: Glass) => Math.min(...glassOverPlates(glass).map((surface) => contrast(text, surface)));

test("BR-13-B uträkningen ger 3,6:1 för stödtext på för tunt glas, som i issuen", () => {
  expect(plates.length).toBeGreaterThan(80);
  expect(worstContrast(tokenColor("muted"), { ...glassIn("light"), fill: 0.72 })).toBeCloseTo(3.6, 1);
  expect(worstContrast(tokenColor("muted", "dark"), { ...glassIn("dark"), fill: 0.88 })).toBeCloseTo(4.2, 1);
});

describe.each(["light", "dark"] as const)("BR-13-B, BR-13-C %s", (mode) => {
  const colorOf = (name: string) => tokenColor(name, mode);

  test.each(["ink", "muted", "pine"])("%s på glas över varje färg en tallrik kan ha har minst 4,5:1", (name) => {
    expect(light).toContain("--glass-filter: blur(20px) saturate(140%);");
    expect(worstContrast(colorOf(name), glassIn(mode))).toBeGreaterThanOrEqual(4.5);
  });

  test.each(["ink", "muted", "pine", "sage", "terracotta", "ochre", "mist"])("texten %s har minst 4,5:1 mot sidan, korten och arken", (name) => {
    for (const surface of [colorOf("bg"), colorOf("milk"), glassIn(mode).color]) expect(contrast(colorOf(name), surface)).toBeGreaterThanOrEqual(4.5);
  });

  test.each(["sage", "terracotta", "ochre", "mist"])("texten i ett märke i %s har minst 4,5:1", (name) => {
    expect(contrast(colorOf(name), colorOf(`${name}Tint`))).toBeGreaterThanOrEqual(4.5);
  });

  test.each(["pine", "sage", "mist"])("bocken och texten på %s har minst 4,5:1", (name) => {
    expect(contrast(colorOf("white"), colorOf(name))).toBeGreaterThanOrEqual(4.5);
  });

  test("ramen på fält och kryssrutor och knoppen på reglagen har minst 3:1", () => {
    for (const surface of [colorOf("bg"), colorOf("milk"), glassIn(mode).color]) expect(contrast(colorOf("control"), surface)).toBeGreaterThanOrEqual(3);
    for (const track of ["control", "pine"]) expect(contrast(colorOf("milk"), colorOf(track))).toBeGreaterThanOrEqual(3);
  });
});

test("BR-13-C i mörkt läge är kort ljusare än bakgrunden, och ark och dockan ljusare än korten", () => {
  const surfaces = [tokenColor("bg", "dark"), tokenColor("milk", "dark"), glassIn("dark").color].map(luminance);
  expect(surfaces).toEqual(surfaces.toSorted((first, second) => first - second));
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
