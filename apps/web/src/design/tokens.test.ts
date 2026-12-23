import { globSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { expect, test } from "vitest";

const src = fileURLToPath(new URL("../", import.meta.url));
const design = readFileSync(new URL("../../../../docs/design/DESIGN.md", import.meta.url), "utf8");
const tokens = readFileSync(new URL("tokens.css", import.meta.url), "utf8");

test("BR-13-A tokens har samma färger som DESIGN.md", () => {
  const documented = [...design.matchAll(/^\| `(\w+)` \| (#\w{6}) \|/gm)].map(([, name, hex]) => `${name} ${hex}`);
  const actual = [...tokens.matchAll(/--color-(\w+): (#\w{6});/g)].map(([, name, hex]) => `${name} ${hex}`);
  expect(documented).toHaveLength(10);
  expect(actual).toEqual(documented);
});

test("BR-13-A färger skrivs bara i tokens.css", () => {
  const strays = globSync("**/*.{css,ts,tsx}", { cwd: src }).filter(
    (file) => file !== "design/tokens.css" && /#[\da-f]{3,8}\b|\b(rgb|hsl|oklch)a?\(/i.test(readFileSync(join(src, file), "utf8")),
  );
  expect(strays).toEqual([]);
});

test("BR-13-A höjder anges inte i vh, som räknar in Androids systemfält i den installerade appen", () => {
  const strays = globSync("**/*.{css,ts,tsx}", { cwd: src }).filter((file) => /\d[sld]?vh\b/.test(readFileSync(join(src, file), "utf8")));
  expect(strays).toEqual([]);
});
