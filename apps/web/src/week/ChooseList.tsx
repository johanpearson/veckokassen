import { portionsFor } from "@veckokassen/domain";
import { Plate } from "../plates/Plate";
import { plateOf } from "../recipes/plate-of";
import { recipePriceText } from "../recipes/price.texts";
import type { SavedRecipe } from "../recipes/saved-recipes";
import { SwapButton } from "./SwapButton";
import type { Swapping } from "./swap-in";
import type { Week } from "./use-week";
import { weekTexts } from "./week.texts";
import { weekLunchboxes } from "./week-lunchboxes";
import { weekUrl } from "./week-url";

interface ChooseListProps {
  recipes: readonly SavedRecipe[];
  week: Week;
  /** Only for suggestions. */
  swapping?: Swapping;
}

export function ChooseList({ recipes, week, swapping }: ChooseListProps) {
  const { inDish } = weekLunchboxes(week, recipes);
  return (
    <ul className="choose-list">
      {recipes.map((recipe) => {
        const { id, title, minutes } = recipe;
        const lunchboxes = inDish.get(id);
        const isChosen = week.recipeIds?.includes(id) ?? false;
        return (
          <li key={id} className={swapping && "swappable"}>
            <a href={`${weekUrl(week.name)}/${id}`}>
              <Plate {...plateOf(recipe)} />
              <div>
                <h2>{title}</h2>
                <span className="support">{weekTexts.facts({ minutes, lunchboxes, price: week.plan && recipePriceText(recipe, portionsFor(week.plan, lunchboxes)) })}</span>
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
