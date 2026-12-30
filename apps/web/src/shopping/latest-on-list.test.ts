import { ownItem, ownWare } from "@veckokassen/domain";
import { expect, test } from "vitest";
import { ifStillTrue } from "./latest-on-list";

const row = (isChecked: boolean, key = "mjölk") => ({ key, item: ownItem(ownWare("mjölk").product, []), isChecked, recipe: undefined, own: [] });
const latest = { text: "Mjölk finns hemma", gone: "mjölk" };

test("BR-16-E, BR-8-B Ångra försvinner när varan är tillbaka på listan, men inte för att den också står på en annan rad", () => {
  expect(ifStillTrue(latest, [])).toBe(latest);
  expect(ifStillTrue(latest, [row(true)])).toBe(latest);
  expect(ifStillTrue(latest, [row(false, "own mjölk")])).toBe(latest);
  expect(ifStillTrue(latest, [row(false)])).toBeUndefined();
});

test("SYN-4-C Ångra för flera varor är kvar tills alla är tillbaka på listan", () => {
  const several = { text: "2 varor finns hemma", gone: ["ris", "salt"] };
  expect(ifStillTrue(several, [row(false, "ris")])).toBe(several);
  expect(ifStillTrue(several, [row(false, "ris"), row(false, "salt")])).toBeUndefined();
});
