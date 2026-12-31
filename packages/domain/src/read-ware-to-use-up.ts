import { isKnownFood } from "./allergens-in.ts";
import { parseIngredient } from "./ingredient.ts";
import { ownWare } from "./own-ware.ts";
import { productFor } from "./products.ts";
import { wordsIn } from "./words-in.ts";

/** So many things that a dish with one of them says nothing about the others, and water. */
const tooWide = new Set(["fisk", "kött", "korv", "fågel", "grönsaker", "frukt", "bär", "nötter", "frön", "kryddmix", "vatten", "pastavatten"]);

/** The ware that somebody has written, without its amount. undefined when the app does not know it, since it must not guess. */
export function readWareToUseUp(text: string): string | undefined {
  const parsed = parseIngredient(text);
  const [item, ...others] = parsed.confident && parsed.quantity ? parsed.items : [];
  const written = item && others.length === 0 ? item : ownWare(text).product.name;
  if (tooWide.has(written)) return undefined;
  const product = productFor(written) ?? productFor(wordsIn(written).join(" "));
  return product?.name ?? (isKnownFood(written) ? written : undefined);
}
