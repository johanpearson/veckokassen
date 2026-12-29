import { readFileSync } from "node:fs";
import { expect, test } from "vitest";
import { ownItem, ownWare, purchaseIn } from "../src/index.ts";

/** What people write on a list, not only what recipes need. */
const commonWares = readFileSync(new URL("common-wares.txt", import.meta.url), "utf8").trim().split(/, |\n/u);
const purchaseFor = (text: string) => purchaseIn(ownItem(ownWare(text).product, [ownWare(text)]));

test("BR-6-C det som man brukar handla har ett uppskattat pris, även utan mängd", () => {
  expect(commonWares.filter((text) => purchaseFor(text)?.kind !== "estimated")).toEqual([]);
});

test.each([
  ["kaffe", 1],
  ["2 kaffe", 2],
  ["2 tandkräm", 2],
  ["2 påsar blöjor strl 4", 2],
  ["3 päron", 3],
  ["6 kiwi", 6],
  // The weight decides how many bags it is.
  ["900 g kaffe", 2],
])("BR-16-B ett antal av en egen vara är förpackningar när den inte räknas i stycken: %s", (text, packs) => {
  expect(purchaseFor(text)?.packs).toBe(packs);
});

test.each([
  ["kaffebönor", "bönor"],
  ["kanelbullar", "kanel"],
  ["maskinsalt", "salt"],
  ["babyolja", "olja"],
  ["kalkonpålägg", "ägg"],
  ["disksvampar", "svampar"],
  ["granatäpple", "äpple"],
  ["räksallad", "sallad"],
])("BR-6-C %s är inte %s", (text, other) => {
  const facts = (name: string) => [purchaseFor(name)?.pack, purchaseFor(name)?.kronor];
  expect(facts(text)).not.toEqual(facts(other));
});
