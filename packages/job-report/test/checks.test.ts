import { expect, test } from "vitest";
import { type CheckedJob, jobOutcome } from "../src/checks.ts";
import { partsOutcome } from "../src/parts.ts";

const ended: Omit<CheckedJob, "job"> = { status: "success", steps: {}, isReplaced: false, failedTests: undefined };
const green = { outcome: "success" };
const red = { outcome: "failure" };
const skipped = { outcome: "skipped" };
const code = { lint: green, types: green, unit: green, quality: green };
const again = "Gör så här: kör jobbet igen. Blir det rött då också, be Claude titta.";

test.each<[string, CheckedJob, string]>([
  ["koden är godkänd", { ...ended, job: "code", steps: code }, "✅ Kodkontrollerna är gröna: allt godkändes."],
  ["två kontroller är röda", { ...ended, job: "code", status: "failure", steps: { ...code, types: red, quality: red } }, "❌ Kodkontrollerna är röda: typerna och kodkvaliteten godkändes inte. Gör så här: be Claude titta."],
  ["paketen gick inte att installera", { ...ended, job: "code", status: "failure", steps: { packages: red, lint: skipped, types: skipped, unit: skipped, quality: skipped } }, `❌ Kodkontrollerna kom aldrig igång: något före dem gick fel. ${again}`],
  ["databasen startade inte", { ...ended, job: "database", status: "failure", steps: { tests: skipped } }, `❌ Databastesterna kom aldrig igång: något före dem gick fel. ${again}`],
  ["ett databastest föll", { ...ended, job: "database", status: "failure", steps: { tests: red } }, "❌ Databastesterna är röda: testkörningen godkändes inte. Gör så här: be Claude titta."],
  ["webbtester föll", { ...ended, job: "web", status: "failure", steps: { tests: red }, failedTests: 2 }, "❌ Webbtesterna är röda: 2 tester godkändes inte. Gör så här: be Claude titta."],
  ["appen eller databasen startade inte", { ...ended, job: "web", status: "failure", steps: { tests: red }, failedTests: 0 }, `❌ Webbtesterna kom aldrig igång: något före dem gick fel. ${again}`],
  ["webbtesterna skrev inget resultat", { ...ended, job: "webkit", status: "failure", steps: { tests: red } }, `❌ Webbtesterna i WebKit kom aldrig igång: något före dem gick fel. ${again}`],
  ["en ny push tog över", { ...ended, job: "web", status: "cancelled", steps: { tests: { outcome: "cancelled" } }, isReplaced: true }, "⏸️ Webbtesterna avbröts: en nyare ändring testas i stället. Du behöver inte göra något."],
  ["tiden tog slut", { ...ended, job: "web", status: "cancelled", steps: { tests: { outcome: "cancelled" } } }, `❌ Webbtesterna avbröts: tiden räckte inte, eller så stoppade någon dem. ${again}`],
  ["alla tester är gröna men något annat är rött", { ...ended, job: "web", status: "failure", steps: { tests: green } }, `❌ Det är oklart hur det gick för webbtesterna: ett annat steg är rött. ${again}`],
])("BR-24-B CI: %s", (_, job, line) => {
  const outcome = jobOutcome(job);
  expect(outcome.line).toBe(line);
  expect(outcome.isFailed).toBe(line.startsWith("❌"));
});

const needs = { code: { result: "success" }, database: { result: "success" }, web: { result: "success" }, webkit: { result: "success" } };

test("BR-24-B slutkontrollen samlar delarna i en lista", () => {
  const { line, log, isFailed } = partsOutcome({ needs: { ...needs, web: { result: "failure" }, webkit: { result: "cancelled" } }, isReplaced: false, status: "failure" });
  expect(line).toBe("❌ Allt är inte grönt: webbtesterna och webbtesterna i WebKit blev inte gröna. Gör så här: öppna den röda delen. Där står vad som hände.");
  expect(log.split("\n")).toEqual(["✅ kodkontrollerna", "✅ databastesterna", "❌ webbtesterna", "❌ webbtesterna i WebKit", `::error::${line}`]);
  expect(isFailed).toBe(true);
});

test("BR-24-B slutkontrollen är grön bara när varje del är det", () => {
  expect(partsOutcome({ needs, isReplaced: false, status: "success" }).line).toBe("✅ Allt är grönt: alla 4 delar godkändes.");
  expect(partsOutcome({ needs: { code: needs.code }, isReplaced: false, status: "failure" }).isFailed).toBe(true);
  expect(partsOutcome({ needs: { ...needs, web: { result: "skipped" } }, isReplaced: false, status: "failure" }).isFailed).toBe(true);
});

test("BR-24-B slutkontrollen säger att en nyare ändring tog över", () => {
  const { line } = partsOutcome({ needs: { ...needs, web: { result: "cancelled" } }, isReplaced: true, status: "failure" });
  expect(line).toBe("⏸️ Testerna avbröts: en nyare ändring testas i stället. Du behöver inte göra något.");
});

test("BR-24-B ett test som föll döljs inte av att en nyare ändring kom efteråt", () => {
  const { line } = partsOutcome({ needs: { ...needs, web: { result: "failure" } }, isReplaced: true, status: "failure" });
  expect(line).toContain("webbtesterna blev inte gröna");
});

test("BR-24-C slutkontrollen säger inte att allt är grönt när den själv är röd", () => {
  const { line, isFailed } = partsOutcome({ needs, isReplaced: false, status: "failure" });
  expect(line).toBe(`❌ Det är oklart hur det gick: alla delar är gröna men slutkontrollen är röd. ${again}`);
  expect(isFailed).toBe(true);
});
