import { offersIn, portionsFor, type StoreWithPrices } from "@veckokassen/domain";
import { Badge } from "../components/Badge";
import { nutritionTexts } from "../recipes/nutrition.texts";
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

/** The time, the lunch boxes, the price, the kcal and the source, and what is cheaper than usual. */
export function RecipeFacts({ recipe, plan, lunchboxes, store }: RecipeFactsProps) {
  const nutrition = nutritionTexts.perPortion(recipe);
  if (!plan) return <span className="support">{weekTexts.facts({ recipe, lunchboxes, price: undefined, nutrition })}</span>;
  const portions = portionsFor(plan, lunchboxes);
  const offers = offersIn(recipe, { portions, store });
  return (
    <>
      <span className="support">{weekTexts.facts({ recipe, lunchboxes, price: recipePriceText(recipe, portions, store), nutrition })}</span>
      {offers.length > 0 && (
        <p className="offer">
          <Badge tone="terracotta">{weekTexts.offers(offers)}</Badge>
        </p>
      )}
    </>
  );
}
