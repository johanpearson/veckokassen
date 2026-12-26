import type { StoreWithPrices } from "@veckokassen/domain";
import { Plate } from "../plates/Plate";
import { plateOf } from "../recipes/plate-of";
import type { SavedRecipe } from "../recipes/saved-recipes";
import { RecipeFacts } from "./RecipeFacts";
import { RestText } from "./RestText";
import { SwapButton } from "./SwapButton";
import type { Swapping } from "./swap-in";
import type { Week } from "./use-week";
import { weekTexts } from "./week.texts";
import { weekLunchboxes } from "./week-lunchboxes";
import type { Rests } from "./week-rests";
import { weekUrl } from "./week-url";

interface ChooseListProps {
  recipes: readonly SavedRecipe[];
  week: Week;
  /** Whose prices to show. */
  store?: StoreWithPrices | undefined;
  /** Only for suggestions. */
  swapping?: Swapping;
  /** What each recipe uses the rest of. Only for suggestions. */
  rests?: Rests;
}

export function ChooseList({ recipes, week, store, swapping, rests }: ChooseListProps) {
  const { inDish } = weekLunchboxes(week, recipes);
  return (
    <ul className="choose-list">
      {recipes.map((recipe) => {
        const { id, title } = recipe;
        const isChosen = week.recipeIds?.includes(id) ?? false;
        return (
          <li key={id} className={swapping && "swappable"}>
            <a href={`${weekUrl(week.name)}/${id}`}>
              <Plate {...plateOf(recipe)} />
              <div>
                <h2>{title}</h2>
                <RecipeFacts recipe={recipe} plan={week.plan} lunchboxes={inDish.get(id)} store={store} />
                <RestText recipeId={id} rests={rests} />
              </div>
            </a>
            <button type="button" className={isChosen ? "choose chosen" : "choose"} aria-label={isChosen ? weekTexts.remove(recipe) : weekTexts.choose(recipe)} disabled={!week.recipeIds} onClick={() => week.toggle(recipe)}>
              <svg viewBox="0 0 20 20" width="20" aria-hidden="true">
                <path d={isChosen ? "M4 10.5L8.5 15L16 6" : "M10 3.5V16.5M3.5 10H16.5"} />
              </svg>
            </button>
            {swapping && <SwapButton recipe={recipe} isInWeek={isChosen} swapping={swapping} />}
          </li>
        );
      })}
    </ul>
  );
}
