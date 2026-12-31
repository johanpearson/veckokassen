import type { SuggestionRequest } from "./candidates.ts";
import { dishOnWeekend, layOutWeek } from "./lay-out-week.ts";
import { suggest } from "./suggest.ts";

/** The id of the dish that may cost more than the others: chosen as if the price did not matter. Slow food if the weekend would have it, or else the first choice. What is to be used up cannot wait for the weekend. undefined when the week has no dinner on Friday or Saturday. */
export function weekendDish(request: SuggestionRequest, freeDays: readonly number[]): string | undefined {
  const found = suggest({ ...request, priceLevel: "any", weekendDish: undefined, useUp: undefined });
  if (found === "tooFew") return undefined;
  const dishes = found.week.flatMap((id) => request.recipes.filter((recipe) => recipe.id === id));
  const days = layOutWeek(dishes, freeDays);
  const usual = dishOnWeekend(dishes.map((dish) => ({ ...dish, day: days.get(dish.id) })));
  return usual?.tags.includes("långkok") ? usual.id : usual && found.week[0];
}
