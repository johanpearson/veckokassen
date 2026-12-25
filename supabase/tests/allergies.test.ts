import { readFileSync } from "node:fs";
import { allergies } from "@veckokassen/domain";
import { expect, test } from "vitest";

test("SYN-3-A databasen har samma allergier som appen", () => {
  const migration = readFileSync(new URL("../migrations/20261225140000_exclusions.sql", import.meta.url), "utf8");
  const [, list = ""] = /name = any \('\{([^}]*)\}'\)/.exec(migration) ?? [];
  expect(list.split(",")).toEqual([...allergies]);
});
