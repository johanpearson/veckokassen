import { expect, test } from "vitest";
import { type DeployNeeds, deployOutcome } from "../src/deploy.ts";

const ok = { result: "success" };
const skipped = { result: "skipped" };
const url = "https://example.github.io/app/";
const published: DeployNeeds = { tested: { ...ok, outputs: { tested: "true" } }, ci: skipped, build: ok, deploy: { ...ok, outputs: { url } } };
const untested = { ...ok, outputs: {} };
const kept = "Appen ligger kvar som den var.";
const open = "Gör så här: öppna den röda delen. Där står vad som hände.";
const again = "Gör så här: kör jobbet igen. Blir det rött då också, be Claude titta.";

test.each<[string, DeployNeeds, string]>([
  ["testerna var redan gröna", published, `✅ Appen på ${url} är uppdaterad: testerna var redan gröna på ändringen.`],
  ["testerna kördes om", { ...published, tested: untested, ci: ok }, `✅ Appen på ${url} är uppdaterad: testerna kördes nu och är gröna.`],
  ["testerna stoppade", { tested: untested, ci: { result: "failure" }, build: skipped, deploy: skipped }, `❌ Appen är inte uppdaterad: testerna blev inte gröna. ${kept} ${open}`],
  ["testerna avbröts", { tested: untested, ci: { result: "cancelled" }, build: skipped, deploy: skipped }, `❌ Appen är inte uppdaterad: testerna avbröts. ${kept} ${again}`],
  ["bygget stoppade", { ...published, build: { result: "failure" }, deploy: skipped }, `❌ Appen är inte uppdaterad: bygget gick fel. ${kept} ${again}`],
  ["publiceringen stoppade", { ...published, deploy: { result: "failure" } }, `❌ Det är oklart om appen är uppdaterad: publiceringen gick fel. ${again}`],
  ["körningen avbröts före publiceringen", { ...published, deploy: skipped }, `❌ Appen är inte uppdaterad: publiceringen hoppades över. ${kept} ${again}`],
  ["adressen saknas", { ...published, deploy: ok }, "✅ Appen är uppdaterad: testerna var redan gröna på ändringen."],
  ["publiceringen avbröts", { ...published, deploy: { result: "cancelled" } }, `❌ Det är oklart om appen är uppdaterad: publiceringen avbröts. ${again}`],
  ["allt hoppades över", { tested: { result: "cancelled" }, ci: skipped, build: skipped, deploy: skipped }, `❌ Appen är inte uppdaterad: testerna hoppades över. ${kept} ${again}`],
])("BR-24-B Deploy: %s", (_, needs, line) => {
  const outcome = deployOutcome(needs);
  expect(outcome.line).toBe(line);
  expect(outcome.isFailed).toBe(line.startsWith("❌"));
});
