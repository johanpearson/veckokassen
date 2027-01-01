// node packages/job-report/src/ci.ts code|database|web|webkit|check|deploy
// In GitHub Actions. Runs even if npm ci failed, so it takes nothing from npm.
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { jobOutcome } from "./checks.ts";
import { deployOutcome } from "./deploy.ts";
import { names } from "./names.ts";
import { partsOutcome } from "./parts.ts";
import { publish } from "./publish.ts";

const isPart = (name: string | undefined): name is keyof typeof names => name !== undefined && Object.hasOwn(names, name);

const { STEPS: steps, NEEDS: needs, STATUS: status = "", HEAD_SHA: head, GITHUB_REPOSITORY: repo, GITHUB_REF: ref = "" } = process.env;
const job = process.argv[2];

/** Only a pull request has a head, and the repo is public, so this needs no key. */
function isReplaced(): boolean {
  if (!head) return false;
  try {
    const newest = execFileSync("git", ["ls-remote", `https://github.com/${repo}`, ref.replace(/merge$/, "head")], { encoding: "utf8", timeout: 20_000 });
    return newest !== "" && !newest.startsWith(head);
  } catch {
    return false;
  }
}

function failedTests(): number | undefined {
  try {
    return JSON.parse(readFileSync("apps/web/test-results/.last-run.json", "utf8")).failedTests.length;
  } catch {
    return undefined;
  }
}

if (job === "check" && needs) publish(partsOutcome({ needs: JSON.parse(needs), status, isReplaced: isReplaced() }));
else if (job === "deploy" && needs) publish(deployOutcome(JSON.parse(needs)));
else if (isPart(job) && steps) publish(jobOutcome({ job, status, steps: JSON.parse(steps), isReplaced: isReplaced(), failedTests: failedTests() }));
else throw new Error(`Needs check or deploy and NEEDS, or STEPS and one of ${Object.keys(names).join(", ")}`);
