// Stop hook: Claude may not finish while typecheck, tests or code-ratchet fail.
// Printing decision "block" keeps Claude working and gives it the reason.
import { spawnSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";

const root = process.env.CLAUDE_PROJECT_DIR ?? process.cwd();
const run = (command) =>
  spawnSync(command, { cwd: root, shell: true, encoding: "utf8", maxBuffer: 64 * 1024 * 1024 });

let input = {};
try {
  input = JSON.parse(readFileSync(0, "utf8"));
} catch {
  // No usable input: run the checks anyway.
}
// Already blocked once this turn. Let Claude stop and report instead of looping.
if (input.stop_hook_active) process.exit(0);
// Nothing to check before stage 0 has set up the project and installed it.
if (!existsSync(`${root}/package.json`) || !existsSync(`${root}/node_modules`)) process.exit(0);
// Nothing changed since main: a question or a read-only session.
const base = run("git merge-base HEAD origin/main").stdout.trim();
const changed = run("git status --porcelain").stdout + (base ? run(`git diff --name-only ${base} HEAD`).stdout : "");
if (!changed.trim()) process.exit(0);

const { scripts = {} } = JSON.parse(readFileSync(`${root}/package.json`, "utf8"));
const failures = [];
for (const name of ["typecheck", "test"]) {
  if (!scripts[name]) continue;
  const result = run(`npm run --silent ${name}`);
  if (result.status !== 0) failures.push(`npm run ${name} failed:\n${(result.stdout + result.stderr).slice(-4000)}`);
}
if (existsSync(`${root}/node_modules/code-ratchet`)) {
  const result = run("npx --no-install code-ratchet");
  // 1 = a file got worse. 2 = it could not run, which is a warning and not a block.
  if (result.status === 1) failures.push(`code-ratchet failed:\n${(result.stdout + result.stderr).slice(-4000)}`);
}
if (failures.length > 0) {
  console.log(JSON.stringify({ decision: "block", reason: failures.join("\n\n") }));
}
