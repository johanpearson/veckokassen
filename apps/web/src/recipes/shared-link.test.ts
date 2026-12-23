import { expect, test } from "vitest";
import { sharedLink } from "./shared-link";

const link = "https://www.exempel.se/recept/gryta";
const query = (shared: Record<string, string>) => `?${new URLSearchParams(shared)}`;

test.each([
  ["länkfältet", { title: "Gryta", text: "https://annan.se", url: link }],
  ["textfältet", { text: link }],
  ["text runt om", { text: `Gryta\n${link}\nHämta vår app: https://app.exempel.se` }],
  ["skiljetecken efter", { text: `Kolla (${link}).` }],
  ["citat före", { text: `"Så god" ${link}` }],
  ["rubriken", { title: link, text: "" }],
])("BR-11-B länken hittas: %s", (_, shared) => {
  expect(sharedLink(query(shared))).toBe(link);
});

test.each(["https://sv.wikipedia.org/wiki/Gryta_(mat)", "https://exempel.se/räksmörgås"])("BR-11-B %s är oförändrad i båda fälten", (address) => {
  expect(sharedLink(query({ url: address }))).toBe(address);
  expect(sharedLink(query({ text: `Se ${address}.` }))).toBe(address);
});

test.each([["<", ">"], ["[", "]"], ["", "…"], ["*", "*"], ["”", "”"]])("BR-11-B tecknen runt länken följer inte med: %s %s", (before, after) => {
  expect(sharedLink(query({ text: `${before}${link}${after}` }))).toBe(link);
});

test.each([["bara text", { title: "Gryta", text: "Mormors bästa" }], ["ingenting", {}]])("BR-11-B ingen länk: %s", (_, shared: Record<string, string>) => {
  expect(sharedLink(query(shared))).toBe("");
});
