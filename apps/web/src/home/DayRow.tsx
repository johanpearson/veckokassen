import { Plate } from "../plates/Plate";
import { plateOf } from "../recipes/plate-of";
import type { SavedRecipe } from "../recipes/saved-recipes";
import { weekTexts } from "../week/week.texts";
import { weekUrl } from "../week/week-url";
import { homeTexts } from "./home.texts";

interface DayRowProps {
  /** "Tor" */
  name: string;
  dish: SavedRecipe | undefined;
  week: string;
}

/** Opens the recipe, or the recipes to choose from when the day has none. */
export function DayRow({ name, dish, week }: DayRowProps) {
  return (
    <li>
      <a href={dish ? `${weekUrl(week)}/${dish.id}` : weekUrl(week)}>
        <span>{name} </span>
        <div>{dish && <Plate {...plateOf(dish)} />}</div>
        <span>
          <strong>{dish?.title ?? homeTexts.noDinner} </strong>
          <span className="support">{dish ? weekTexts.facts({ recipe: dish, lunchboxes: undefined, price: undefined }) : homeTexts.add}</span>
        </span>
        <svg viewBox="0 0 24 24" width="24" aria-hidden="true">
          <path d={dish ? "M9 5l7 7-7 7" : "M12 5v14M5 12h14"} />
        </svg>
      </a>
    </li>
  );
}
