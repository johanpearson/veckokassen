import { Plate } from "../plates/Plate";
import { plateOf } from "../recipes/plate-of";
import type { SavedRecipe } from "../recipes/saved-recipes";
import { weekTexts } from "../week/week.texts";
import { weekUrl } from "../week/week-url";
import { homeTexts } from "./home.texts";
import { Row } from "./Row";

interface DayRowProps {
  /** "Tor" */
  name: string;
  dish: SavedRecipe | undefined;
  week: string;
  /** Välj recept takes no more dishes. */
  isFull: boolean;
}

/** Opens the recipe, or the recipes to choose from when the day has none and the week has room for it. */
export function DayRow({ name, dish, week, isFull }: DayRowProps) {
  if (dish) {
    const text = weekTexts.facts({ recipe: dish, lunchboxes: undefined, price: undefined });
    return <Row name={name} plate={<Plate {...plateOf(dish)} />} title={dish.title} link={{ url: `${weekUrl(week)}/${dish.id}`, text, icon: "M9 5l7 7-7 7" }} />;
  }
  return <Row name={name} title={homeTexts.noDinner} {...(!isFull && { link: { url: weekUrl(week), text: homeTexts.add, icon: "M12 5v14M5 12h14" } })} />;
}
