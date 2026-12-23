import { readdirSync, readFileSync } from "node:fs";
import { unitNames } from "@veckokassen/domain";
import { expect, test } from "vitest";

test("BR-11-D databasen har samma enheter som ingredienstolken", () => {
  const folder = new URL("../migrations/", import.meta.url);
  const migrations = readdirSync(folder).map((file) => readFileSync(new URL(file, folder), "utf8")).join("\n");
  const [, list = ""] = /create type public\.unit as enum \(([^)]*)\)/.exec(migrations) ?? [];
  expect([...list.matchAll(/'([^']+)'/g)].map(([, unit]) => unit)).toEqual(unitNames);
});
