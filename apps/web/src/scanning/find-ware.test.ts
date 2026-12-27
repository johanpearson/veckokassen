import { expect, test } from "vitest";
import { listRows } from "../shopping/list-rows";
import type { OwnItem } from "../shopping/own-item";
import { findWare } from "./find-ware";

const own = (text: string, place: OwnItem["place"] = null): OwnItem => ({ id: text, text, place, markedOn: place && "2026-12-28" });
const rows = (...items: OwnItem[]) => listRows({ toBuy: [], atHome: [] }, items);

test("BR-17-A en vara på listan hittas på sitt namn, även när hushållet har skrivit en mängd", () => {
  expect(findWare(["kaffe"], rows(own("ost"), own("2 kaffe")))).toMatchObject({ ware: "kaffe", row: { key: "own kaffe", isChecked: false } });
});

test("BR-17-A gäller koden flera varor väljs den som är kvar att köpa", () => {
  const toBuy = rows(own("matfett", "basket"), own("smör"));
  expect(findWare(["matfett", "smör"], toBuy)).toMatchObject({ ware: "smör", row: { isChecked: false } });
  expect(findWare(["margarin", "matfett"], toBuy)).toMatchObject({ ware: "matfett", row: { isChecked: true } });
});

test("BR-17-A en vara som finns hemma står på listan, men det som ska köpas eller är köpt går före", () => {
  expect(findWare(["kaffe"], rows(own("kaffe", "home")))).toMatchObject({ row: { key: "own kaffe" }, before: "home" });
  expect(findWare(["kaffe", "te"], rows(own("kaffe", "home"), own("te", "basket")))).toMatchObject({ ware: "te", row: { isChecked: true } });
});

test("BR-17-C en vara som inte står på listan har ingen rad, och en okänd kod ingen vara", () => {
  expect(findWare(["smör", "matfett"], rows(own("ost")))).toEqual({ ware: "smör", row: undefined, before: "list" });
  expect(findWare([], rows(own("ost")))).toBeUndefined();
});
