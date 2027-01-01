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

/** The time and the lunch boxes, the price, the kcal and the source, and what is cheaper than usual. */
export function RecipeFacts({ recipe, plan, lunchboxes, store }: RecipeFactsProps) {
  const portions = plan && portionsFor(plan, lunchboxes);
  const price = portions ? recipePriceText(recipe, portions, store) : undefined;
  const offers = portions ? offersIn(recipe, { portions, store }) : [];
  return (
    <>
      {weekTexts.facts({ recipe, lunchboxes, price, nutrition: nutritionTexts.perPortion(recipe) }).map((row) => (
        <p key={row} className="support">
          {row}
        </p>
      ))}
      {offers.length > 0 && (
        <p className="offer">
          <Badge tone="terracotta">{weekTexts.offers(offers)}</Badge>
        </p>
      )}
    </>
  );
}
