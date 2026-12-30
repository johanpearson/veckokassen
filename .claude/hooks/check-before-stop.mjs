// Stop hook: Claude may not finish while typecheck, tests or code-ratchet fail.
// Printing decision "block" keeps Claude working and gives it the reason.
import { exec, spawnSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";

const root = process.env.CLAUDE_PROJECT_DIR ?? process.cwd();
const run = (command) =>
  spawnSync(command, { cwd: root, shell: true, encoding: "utf8", maxBuffer: 64 * 1024 * 1024 });
/** The exit code and the end of the output, also when the command fails. Without a number when it was killed. */
const check = (command) =>
  new Promise((resolve) => {
    exec(command, { cwd: root, maxBuffer: 64 * 1024 * 1024 }, (error, stdout, stderr) =>
      resolve({ status: error ? error.code : 0, output: (stdout + stderr).slice(-4000) }),
    );
  });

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
// At the same time, since none of them changes a file that another one reads.
const checks = ["typecheck", "test"]
  .filter((name) => scripts[name])
  .map(async (name) => {
    const { status, output } = await check(`npm run --silent ${name}`);
    return status !== 0 && `npm run ${name} failed:\n${output}`;
  });
if (existsSync(`${root}/node_modules/code-ratchet`)) {
  checks.push(
    check("npx --no-install code-ratchet").then(
      // 1 = a file got worse. 2 = it could not run, which is a warning and not a block.
      ({ status, output }) => status === 1 && `code-ratchet failed:\n${output}`,
    ),
  );
}
const failures = (await Promise.all(checks)).filter(Boolean);
if (failures.length > 0) {
  console.log(JSON.stringify({ decision: "block", reason: failures.join("\n\n") }));
}
