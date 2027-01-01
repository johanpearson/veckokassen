// node packages/job-report/src/main.ts prices
// In GitHub Actions. Runs before npm ci, so it takes nothing from npm.
import { appendFileSync } from "node:fs";
import { jobs } from "./jobs.ts";
import { runJob } from "./run-job.ts";

const isJob = (name: string | undefined): name is keyof typeof jobs => name !== undefined && Object.hasOwn(jobs, name);

const { SUPABASE_URL: url, KEY: key, QUERY: query = "", GITHUB_OUTPUT: output, GITHUB_STEP_SUMMARY: summary } = process.env;
const job = process.argv[2];
if (!isJob(job) || !url || !key) throw new Error(`Needs SUPABASE_URL, KEY and one of ${Object.keys(jobs).join(", ")}`);

const { line, isFailed, log } = await runJob({ job, query, url, key }, fetch);
console.log(log);
// The name of the next step, which GitHub's app shows in its list.
if (output) appendFileSync(output, `result=${line}\n`);
if (summary) appendFileSync(summary, `${line}\n\n`);
if (isFailed) process.exitCode = 1;
