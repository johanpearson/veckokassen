import { wareToUseUp } from "@veckokassen/domain";
import { quantityText } from "../recipes/quantity.texts";
import type { WeekPlan } from "../week/week-plan";

type WareOnPlan = WeekPlan["useUp"][number];

/** "purjo", or "grädde 2 dl" as on the list. */
function nameOf(written: WareOnPlan): string {
  const { name, quantity } = wareToUseUp(written);
  return quantity ? `${name} ${quantityText(quantity)}` : name;
}

export const useUpTexts = {
  label: "Behöver ätas upp",
  hint: "Skriv det ni har öppnat eller som snart blir gammalt. Appen försöker hitta en rätt till varje vara, tidigt i veckan. Skriver ni en mängd dras den av från inköpslistan.",
  example: "t.ex. 2 dl grädde",
  add: "Lägg till",
  remove: (written: WareOnPlan) => `Ta bort ${nameOf(written)}`,
  name: (written: WareOnPlan) => {
    const name = nameOf(written);
    return name.charAt(0).toUpperCase() + name.slice(1);
  },
  unknown: (text: string) => `Appen känner inte igen "${text}". Skriv en råvara i taget, till exempel purjo eller grädde.`,
  full: "Högst fem varor. Ta bort en för att lägga till en annan.",
};
