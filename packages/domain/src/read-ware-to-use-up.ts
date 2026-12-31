import type { Quantity } from "./added-quantities.ts";
import { isKnownFood } from "./allergens-in.ts";
import { parseIngredient } from "./ingredient.ts";
import { ownWare } from "./own-ware.ts";
import { productFor } from "./products.ts";
import type { WareToUseUp } from "./ware-to-use-up.ts";
import { wordsIn } from "./words-in.ts";

/** So many things that a dish with one of them says nothing about the others, and water. */
const tooWide = new Set(["fisk", "kött", "korv", "fågel", "grönsaker", "frukt", "bär", "nötter", "frön", "kryddmix", "vatten", "pastavatten"]);

/** "2-3 dl" and "1 burk (200 g)" do not say for certain how much there is. */
const isUncertain = (text: string) => /[(–-]|\d x \d/u.test(text);

/** With the name as it is written. */
function readIn(text: string): WareToUseUp {
  const parsed = parseIngredient(text);
  if (parsed.confident && parsed.quantity) {
    const [item, ...others] = parsed.items;
    if (item && others.length === 0) return { name: item, quantity: parsed.quantity };
  }
  const { product, quantity } = ownWare(text);
  return { name: product.name, quantity };
}

/** Less than a hundredth is nothing. */
const rounded = ({ amount, unit }: Quantity): Quantity | undefined => (amount >= 0.01 ? { amount: Number(amount.toFixed(2)), unit } : undefined);

/** isKnownFood does not look at digits, and "purjo 070-1234567" is more than a ware. */
const onlyWords = /^[\p{L} -]+$/u;

/** The ware that somebody has written. undefined when the app does not know it, since it must not guess. */
export function readWareToUseUp(text: string): WareToUseUp | undefined {
  // "grädde, 2dl"
  const { name: written, quantity } = readIn(text.replace(/,(?!\d)/gu, " ").replace(/(\d)(?=\p{L})/gu, "$1 "));
  if (tooWide.has(written)) return undefined;
  const product = productFor(written) ?? productFor(wordsIn(written).join(" "));
  const name = product?.name ?? (onlyWords.test(written) && isKnownFood(written) ? written : undefined);
  return name === undefined ? undefined : { name, quantity: quantity && !isUncertain(text) ? rounded(quantity) : undefined };
}
