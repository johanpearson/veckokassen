import type { StoreWithPrices } from "@veckokassen/domain";
import { Check, Plus } from "lucide-react";
import "../components/Surface.css";
import { Plate } from "../plates/Plate";
import { plateOf } from "../recipes/plate-of";
import type { SavedRecipe } from "../recipes/saved-recipes";
import "./ChooseList.css";
import { RecipeFacts } from "./RecipeFacts";
import { RestText } from "./RestText";
import { SwapButton } from "./SwapButton";
import type { Swapping } from "./swap-in";
import type { Week } from "./use-week";
import { UsesUpText } from "./UsesUpText";
import { weekTexts } from "./week.texts";
import { weekLunchboxes } from "./week-lunchboxes";
import type { Rests } from "./week-rests";
import { weekUrl } from "./week-url";
import { WishesText } from "./WishesText";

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
        const Icon = isChosen ? Check : Plus;
        return (
          <li key={id} className={["surface-milk", isChosen && "in-week", swapping && "swappable"].filter(Boolean).join(" ")}>
            <a href={`${weekUrl(week.name)}/${id}`}>
              <Plate {...plateOf(recipe)} />
              <div>
                <h2>{title}</h2>
                <RecipeFacts recipe={recipe} plan={week.plan} lunchboxes={inDish.get(id)} store={store} />
                <WishesText recipe={recipe} plan={week.plan} />
                <UsesUpText recipe={recipe} plan={week.plan} />
                <RestText recipeId={id} rests={rests} />
              </div>
            </a>
            <button type="button" className="choose" aria-label={isChosen ? weekTexts.remove(recipe) : weekTexts.choose(recipe)} disabled={!week.recipeIds} onClick={() => week.toggle(recipe)}>
              <Icon size={22} aria-hidden="true" />
            </button>
            {swapping && <SwapButton recipe={recipe} isInWeek={isChosen} swapping={swapping} />}
          </li>
        );
      })}
    </ul>
  );
}
