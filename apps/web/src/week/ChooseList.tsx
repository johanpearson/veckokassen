import { portionsFor } from "@veckokassen/domain";
import { useLayoutEffect } from "react";
import { restoreScroll } from "../navigation/memory";
import { Plate } from "../plates/Plate";
import { plateOf } from "../recipes/plate-of";
import { recipePriceText } from "../recipes/price.texts";
import type { SavedRecipe } from "../recipes/saved-recipes";
import type { Week } from "./use-week";
import { weekTexts } from "./week.texts";
import { weekUrl } from "./week-url";

export function ChooseList({ recipes, week }: { recipes: readonly SavedRecipe[]; week: Week }) {
  useLayoutEffect(restoreScroll, []);
  return (
    <ul className="choose-list">
      {recipes.map((recipe) => {
        const { id, title, minutes } = recipe;
        const isChosen = week.recipeIds?.includes(id);
        return (
          <li key={id}>
            <a href={`${weekUrl(week.name)}/${id}`}>
              <Plate {...plateOf(recipe)} />
              <div>
                <h2>{title}</h2>
                <span className="support">{weekTexts.facts(minutes, week.plan && recipePriceText(recipe, portionsFor(week.plan)))}</span>
              </div>
            </a>
            <button type="button" className={isChosen ? "choose chosen" : "choose"} aria-label={isChosen ? weekTexts.remove(recipe) : weekTexts.choose(recipe)} disabled={!week.recipeIds} onClick={() => week.toggle(recipe)}>
              <svg viewBox="0 0 20 20" width="20" aria-hidden="true">
                <path d={isChosen ? "M4 10.5L8.5 15L16 6" : "M10 3.5V16.5M3.5 10H16.5"} />
              </svg>
            </button>
          </li>
        );
      })}
    </ul>
  );
}
