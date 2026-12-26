import { offersIn, portionsFor, type StoreWithPrices } from "@veckokassen/domain";
import { recipePriceText } from "../recipes/price.texts";
import type { SavedRecipe } from "../recipes/saved-recipes";
import type { Week } from "./use-week";
import { weekTexts } from "./week.texts";

interface RecipeFactsProps {
  recipe: SavedRecipe;
  plan: Week["plan"];
  lunchboxes: number | undefined;
  /** Whose prices to show. */
  store: StoreWithPrices | undefined;
}

/** The time, the lunch boxes and the price, and what is cheaper than usual. */
export function RecipeFacts({ recipe, plan, lunchboxes, store }: RecipeFactsProps) {
  const { minutes } = recipe;
  if (!plan) return <span className="support">{weekTexts.facts({ minutes, lunchboxes, price: undefined })}</span>;
  const portions = portionsFor(plan, lunchboxes);
  const offers = offersIn(recipe, { portions, store });
  return (
    <>
      <span className="support">{weekTexts.facts({ minutes, lunchboxes, price: recipePriceText(recipe, portions, store) })}</span>
      {offers.length > 0 && <p className="offer">{weekTexts.offers(offers)}</p>}
    </>
  );
}
