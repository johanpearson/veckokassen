import { spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { afterEach, beforeEach, expect, test } from "vitest";

const script = fileURLToPath(new URL("../src/ci.ts", import.meta.url));
let folder: string;
beforeEach(() => {
  folder = mkdtempSync(join(tmpdir(), "ci-"));
});
afterEach(() => rmSync(folder, { recursive: true }));

/** As in GitHub, but git is a script that says what the newest push is. */
function report(job: string, env: Readonly<Record<string, string>>) {
  const output = join(folder, "output");
  writeFileSync(join(folder, "git"), '#!/bin/sh\n[ "$3" = refs/pull/7/head ] && echo "new refs/pull/7/head"\n', { mode: 0o755 });
  const { status } = spawnSync(process.execPath, [script, job], { cwd: folder, env: { PATH: `${folder}:${process.env.PATH}`, GITHUB_OUTPUT: output, GITHUB_REPOSITORY: "a/b", GITHUB_REF: "refs/pull/7/merge", ...env } });
  return { status, output: readFileSync(output, "utf8") };
}

test("BR-24-A raden blir namnet på nästa steg, och säger hur många webbtester som föll", () => {
  mkdirSync(join(folder, "apps/web/test-results"), { recursive: true });
  writeFileSync(join(folder, "apps/web/test-results/.last-run.json"), JSON.stringify({ status: "failed", failedTests: ["a", "b"] }));
  expect(report("web", { STATUS: "failure", STEPS: JSON.stringify({ tests: { outcome: "failure" } }) })).toEqual({ status: 1, output: "result=❌ Webbtesterna är röda: 2 tester godkändes inte. Gör så här: be Claude titta.\n" });
});

test("BR-24-B bara en nyare push gör ett avbrott till något som sköter sig självt", () => {
  const cancelled = { STATUS: "cancelled", STEPS: "{}" };
  expect(report("web", { ...cancelled, HEAD_SHA: "old" }).status).toBe(0);
  expect(report("web", { ...cancelled, HEAD_SHA: "new" }).status).toBe(1);
  expect(report("web", cancelled).status).toBe(1);
});
