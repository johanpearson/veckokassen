import { ownItem, ownWare } from "@veckokassen/domain";
import { expect, test } from "vitest";
import { ifStillTrue } from "./latest-on-list";

const row = (isChecked: boolean) => ({ item: ownItem(ownWare("mjölk").product, []), isChecked });
const latest = { text: "Mjölk finns hemma", gone: "mjölk" };

test("BR-16-E, BR-8-B Ångra försvinner när varan är tillbaka på listan, men inte när en annan del av den redan är köpt", () => {
  expect(ifStillTrue(latest, [])).toBe(latest);
  expect(ifStillTrue(latest, [row(true)])).toBe(latest);
  expect(ifStillTrue(latest, [row(false)])).toBeUndefined();
});
