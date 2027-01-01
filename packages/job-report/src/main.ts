// node packages/job-report/src/main.ts prices
// In GitHub Actions. Runs before npm ci, so it takes nothing from npm.
import { jobs } from "./jobs.ts";
import { publish } from "./publish.ts";
import { runJob } from "./run-job.ts";

const isJob = (name: string | undefined): name is keyof typeof jobs => name !== undefined && Object.hasOwn(jobs, name);

const { SUPABASE_URL: url, KEY: key, QUERY: query = "" } = process.env;
const job = process.argv[2];
if (!isJob(job) || !url || !key) throw new Error(`Needs SUPABASE_URL, KEY and one of ${Object.keys(jobs).join(", ")}`);

publish(await runJob({ job, query, url, key }, fetch));
