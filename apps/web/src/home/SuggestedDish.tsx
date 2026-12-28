import { Plate } from "../plates/Plate";
import { plateOf } from "../recipes/plate-of";
import type { SavedRecipe } from "../recipes/saved-recipes";
import { homeTexts } from "./home.texts";

/** What a row with a suggested dish has in it. */
export const SuggestedDish = ({ dish }: { dish: SavedRecipe }) => (
  <>
    <Plate {...plateOf(dish)} />
    <span>
      <strong>{dish.title} </strong>
      <span className="support">{homeTexts.facts(dish)}</span>
    </span>
  </>
);
