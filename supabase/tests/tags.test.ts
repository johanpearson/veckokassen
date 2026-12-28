import { readdirSync, readFileSync } from "node:fs";
import { recipeTags, wishedStyles } from "@veckokassen/domain";
import { expect, test } from "vitest";

const folder = new URL("../migrations/", import.meta.url);
const migrations = readdirSync(folder).toSorted().map((file) => readFileSync(new URL(file, folder), "utf8")).join("\n");

test("BR-1-B databasen har samma taggar som appen", () => {
  const [, list = ""] = /tags <@ array\[([^\]]*)\]/.exec(migrations) ?? [];
  expect([...list.matchAll(/'([^']+)'/g)].map(([, tag]) => tag)).toEqual([...recipeTags]);
});

test("BR-4-E databasen har samma önskemål som appen", () => {
  const latest = migrations.split("constraint styles_are_chosen_or_not check").at(-1)?.split("<@")[0] ?? "";
  expect([...latest.matchAll(/value -> '([^']+)'/g)].map(([, style]) => style)).toEqual([...wishedStyles]);
});
