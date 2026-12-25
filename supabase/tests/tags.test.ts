import { readdirSync, readFileSync } from "node:fs";
import { recipeTags } from "@veckokassen/domain";
import { expect, test } from "vitest";

test("BR-1-B databasen har samma taggar som appen", () => {
  const folder = new URL("../migrations/", import.meta.url);
  const migrations = readdirSync(folder).map((file) => readFileSync(new URL(file, folder), "utf8")).join("\n");
  const [, list = ""] = /tags <@ array\[([^\]]*)\]/.exec(migrations) ?? [];
  expect([...list.matchAll(/'([^']+)'/g)].map(([, tag]) => tag)).toEqual([...recipeTags]);
});
