import { globSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { expect, test } from "vitest";

const src = fileURLToPath(new URL("../", import.meta.url));
const design = readFileSync(new URL("../../../../docs/design/DESIGN.md", import.meta.url), "utf8");
const tokens = readFileSync(new URL("tokens.css", import.meta.url), "utf8");

/** The dark mode is the last part of the file. */
const [light, dark] = tokens.split(':root[data-look="dark"]').map((css) => [...css.matchAll(/--color-(\w+): (#\w{6});/g)].map(([, name, hex]) => `${name} ${hex}`));
const rows = [...design.matchAll(/^\| `(\w+)` \| (#\w{6}) \| (#\w{6}) \|/gm)];

test("BR-13-A, BR-13-C tokens har samma färger som DESIGN.md i båda lägena", () => {
  expect(rows).toHaveLength(15);
  expect(light).toEqual(rows.map(([, name, hex]) => `${name} ${hex}`));
  expect(dark).toEqual(rows.map(([, name, , hex]) => `${name} ${hex}`));
});

test("BR-13-A allt utseende kommer från tokens som finns, så att inget gammalt färgnamn är kvar", () => {
  const files = globSync("**/*.{css,tsx}", { cwd: src }).map((file) => readFileSync(join(src, file), "utf8"));
  const defined = new Set(files.flatMap((file) => [...file.matchAll(/(--[\w-]+):/g)].map(([, name]) => name)));
  // Names that end with a dash are put together in the code.
  const used = files.flatMap((file) => [...file.matchAll(/var\((--[\w-]+)\)/g)].map(([, name]) => name));
  expect([...new Set(used)].filter((name) => !defined.has(name))).toEqual([]);
});

test("BR-13-A mobilens statusfält, startbilden och ikonen har de nya färgerna", () => {
  const read = (file: string) => readFileSync(new URL(`../../${file}`, import.meta.url), "utf8");
  const colorOf = (name: string) => design.match(new RegExp(`^\\| \`${name}\` \\| (#\\w{6})`, "m"))?.[1];
  const paper = colorOf("bg");
  const darkPaper = rows.find(([, name]) => name === "bg")?.[3];
  expect(JSON.parse(read("public/manifest.webmanifest"))).toMatchObject({ theme_color: paper, background_color: paper });
  expect(read("index.html")).toContain(`<meta name="theme-color" content="${paper}" />`);
  expect(read("index.html")).toContain(`isDark ? "${darkPaper}" : "${paper}"`);
  expect(read("public/icon.svg")).toContain(`<path fill="${colorOf("pine")}" d="M0 0h100v100H0z" />`);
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

test("BR-13-A ikonerna kommer från lucide-react, så bara tallrikarna ritas för hand", () => {
  const drawn = globSync("**/*.tsx", { cwd: src }).filter((file) => !file.startsWith("plates/") && readFileSync(join(src, file), "utf8").includes("<svg"));
  expect(drawn).toEqual([]);
});

test("BR-13-A chips och kryssrutor finns bara i sina komponenter, så att de ser likadana ut överallt", () => {
  const filesWith = (text: string) => globSync("**/*.tsx", { cwd: src }).filter((file) => readFileSync(join(src, file), "utf8").includes(text));
  expect(filesWith('type="checkbox"')).toEqual(["components/CheckBox.tsx"]);
  expect(filesWith('className="chip"')).toEqual(["components/Chip.tsx"]);
});

test("BR-13-A bara typsnittets vikter i DESIGN.md laddas och används", () => {
  const documented = new Set([...design.matchAll(/^\| .+ \| `--font-\w+` \| [^|]+ \| (\d+) \|/gm)].map(([, weight]) => weight));
  const styles = globSync("**/*.css", { cwd: src }).map((file) => readFileSync(join(src, file), "utf8")).join("\n");
  const loaded = [...styles.matchAll(/familjen-grotesk\/(\d+)\.css/g)].map(([, weight]) => weight);
  const used = [...styles.matchAll(/font-weight: (\w+)/g)].map(([, weight]) => weight);
  expect(new Set(loaded)).toEqual(documented);
  expect(new Set([...used, ...documented])).toEqual(documented);
});
