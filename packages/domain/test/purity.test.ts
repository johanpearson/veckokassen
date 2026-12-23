import { spawnSync } from "node:child_process";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { afterAll, expect, test } from "vitest";

const domain = fileURLToPath(new URL("..", import.meta.url));
const oxlint = fileURLToPath(new URL("../../../node_modules/.bin/oxlint", import.meta.url));
const samples = mkdtempSync(join(tmpdir(), "domain-purity-"));
afterAll(() => rmSync(samples, { recursive: true }));

/** Lints a sample with the domain's own rules. */
function lint(code: string) {
  const file = join(samples, "sample.ts");
  writeFileSync(file, code);
  return spawnSync(oxlint, ["-c", join(domain, ".oxlintrc.json"), file], { encoding: "utf8" });
}

test.each([
  ["React", `import { useState } from "react"; export const x = useState;`],
  ["en typ från React", `import type { FC } from "react"; export type X = FC;`],
  ["React via export", `export { useState } from "react";`],
  ["React via import()", `export const x = () => import("react");`],
  ["import() med variabelt namn", `export const x = (name: string) => import(name);`],
  ["React via import() som typ", `export type X = import("react").FC;`],
  ["Supabase", `import { createClient } from "@supabase/supabase-js"; export const x = createClient;`],
  ["nätverk via import", `import { get } from "node:https"; export const x = get;`],
  ["nätverk via fetch", `export const x = () => fetch("https://exempel.se");`],
  ["nätverk via globalThis", `export const x = () => globalThis.fetch("https://exempel.se");`],
  ["klockan via Date.now", `export const x = () => Date.now();`],
  ["klockan via new Date", `export const x = () => new Date();`],
  ["klockan via setTimeout", `export const x = (f: () => void) => setTimeout(f, 1);`],
  ["klockan via Temporal", `export const x = () => Temporal.Now.instant();`],
  ["klockan via Intl", `export const x = () => new Intl.DateTimeFormat("sv").format();`],
  ["slump", `export const x = () => Math.random();`],
  ["appen", `import { x } from "../../../apps/web/src/main"; export const y = x;`],
])("BR-10-A stoppar %s i packages/domain", (_name, code) => {
  const result = lint(code);
  expect(result.stdout).toContain("sample.ts");
  expect(result.status).toBe(1);
});

test("BR-10-A släpper igenom ren TypeScript", () => {
  const result = lint(`import { a } from "./a.ts"; export const x = (n: number) => Math.round(n * a);`);
  expect(result.stdout).not.toContain("sample.ts");
  expect(result.status).toBe(0);
});
