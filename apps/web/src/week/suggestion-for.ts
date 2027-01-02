import { bestFirst, countedTypes, fewestPromised, isAtLeast, type Limits, limitsOf, noWishes, portionsFor, rememberedWeeks, replacementFor, slowDishesIn, suggest, type SuggestionRequest, weekendDish, type WeeksAgo, toUseUp, usesMoreOf, wishedStyles } from "@veckokassen/domain";
import { isReserve } from "../recipes/is-reserve";
import { isNew } from "../recipes/receptapi";
import type { AnyRecipe } from "../recipes/saved-recipes";
import { tagsOf } from "../recipes/tags-of";
import type { PriceSource } from "../shopping/list-stores";
import { freeDays } from "./lay-out";
import { everydayWishes, isSlowWanted, withSlowShown } from "./slow-weekend";
import { dishesIn } from "./week-lunchboxes";
import type { LoadedWeek } from "./week-recipes";
import { type PricedWeek, storeForEmpty, storeIn } from "./week-store";
import { dearerDishIn, hasDearerWeekend } from "./weekend";

/** What Välj recept shows, until the screen is opened again from Planera. */
export interface Suggestion {
  readonly week: string;
  /** The choices that it follows. */
  readonly choices: string;
  readonly seed: number;
  /** Those that were in the week already come first. */
  readonly recipeIds: readonly string[];
  /** How many of the recipes that follow the choices. 0 when they are too few for a week. */
  readonly count: number;
  /** The store that the week is planned for. undefined when no store has a price. */
  readonly storeId: string | undefined;
  /** The weeks that the person has asked for another than. Only when the cheapest is wanted. */
  readonly seenWeeks?: readonly (readonly string[])[];
}

/** With the store that the household has chosen, when the price matters. */
export const choicesOf = ({ plan, exclusions: { allergies, dislikes }, stores }: Pick<LoadedWeek, "plan" | "exclusions" | "stores">) =>
  JSON.stringify([plan.dinners, countedTypes.map((type) => (isAtLeast(type, plan) ? `minst ${plan[type]}` : plan[type])), wishedStyles.map((style) => plan[style]), plan.priceLevel, plan.priceLevel === "budget" ? plan.budget : undefined, plan.useUp, hasDearerWeekend(plan), plan.priceLevel === "any" ? undefined : stores.find(({ isForWeek }) => isForWeek)?.storeId, allergies, dislikes]);

interface Wanted {
  readonly week: Pick<LoadedWeek, "recipeIds" | "dishes" | "recentWeeks" | "plan" | "exclusions">;
  readonly recipes: readonly AnyRecipe[];
  readonly seed: number;
  /** Those that somebody has changed from. */
  readonly swappedOut: readonly string[];
  readonly seenWeeks?: readonly (readonly string[])[];
}

export interface Asked extends Wanted {
  /** "2026-W53" */
  readonly name: string;
  readonly week: Wanted["week"] & PricedWeek & Pick<LoadedWeek, "firstDay">;
  /** Not for the weekend, since the weeks with them there have been seen. */
  readonly notOnWeekend?: readonly string[];
}

/** If only last week counted, the same recipes would come every other week. */
export const weeksAgoOf = ({ id }: AnyRecipe, { recentWeeks }: Pick<LoadedWeek, "recentWeeks">): WeeksAgo | undefined =>
  rememberedWeeks.find((weeksAgo) => recentWeeks[weeksAgo - 1]?.includes(id));

/** The starter pack is mostly cheap everyday food, so with "cheapest" it competes by price like all the others. */
const requestFor = ({ week: { plan, exclusions, recentWeeks, recipeIds, dishes }, recipes, seed, seenWeeks = [] }: Omit<Wanted, "swappedOut">): SuggestionRequest => ({
  recipes: recipes.map((recipe) => ({ id: recipe.id, minutes: recipe.minutes, servings: recipe.servings, ingredients: recipe.ingredients, statedAllergies: recipe.statedAllergies, tags: tagsOf(recipe), isSaved: recipe.hearts.length > 0, isNew: isNew(recipe, Date.now()), isReserve: plan.priceLevel !== "cheapest" && isReserve(recipe), weeksAgo: weeksAgoOf(recipe, { recentWeeks }) })),
  dinners: plan.dinners,
  frequencies: plan,
  styles: everydayWishes(plan),
  exclusions,
  seed,
  priceLevel: plan.priceLevel,
  budget: plan.priceLevel === "budget" ? plan.budget : undefined,
  portions: portionsFor(plan),
  lunchboxes: plan.lunchboxes,
  inWeek: dishesIn({ recipeIds, dishes }, recipes),
  ...toUseUp(plan.useUp),
  seenWeeks,
});

/** Without those that somebody has changed from. */
export function requestWithout({ swappedOut, ...asked }: Wanted): SuggestionRequest {
  const request = requestFor(asked);
  return { ...request, recipes: request.recipes.filter(({ id }) => !swappedOut.includes(id)) };
}

/** Why there are few suggestions. The order does not matter, so any seed gives the same. */
export const limitsFor = (asked: Omit<Wanted, "seed">): Limits => limitsOf(requestWithout({ ...asked, seed: 0 }));

/** The cheapest first, also among those that are in the week already. */
function cheapestFirst(ids: readonly string[], request: SuggestionRequest): readonly string[] {
  const recipes = request.recipes.filter(({ id }) => ids.includes(id));
  const inOrder = recipes.toSorted(bestFirst({ ...request, recipes }));
  return [...new Set([...inOrder.map(({ id }) => id), ...ids])];
}

/** First those that use up what the dishes of the week do not. */
function usingUpFirst(ids: readonly string[], request: SuggestionRequest, week: readonly string[]): readonly string[] {
  const { recipes } = request;
  const countIn = usesMoreOf(request)(recipes.filter(({ id }) => week.includes(id)));
  const counts = new Map(recipes.map((recipe) => [recipe.id, countIn(recipe)]));
  return ids.toSorted((a, b) => (counts.get(b) ?? 0) - (counts.get(a) ?? 0));
}

interface Plan {
  readonly request: SuggestionRequest & { readonly store: PriceSource | undefined };
  readonly week: readonly string[];
  readonly others: readonly string[];
}

function planIn(request: SuggestionRequest, store?: PriceSource): Plan {
  const priced = { ...request, store };
  const found = suggest(priced);
  return { request: priced, ...(found === "tooFew" ? { week: [], others: [] } : found) };
}

const withAnyPrice = <Week extends Pick<LoadedWeek, "plan">>(week: Week): Week => ({ ...week, plan: { ...week.plan, priceLevel: "any" } });

/** With slow food on the weekend, if the household wants that. Always for a week that has recipes, since then it is only one to choose. */
const withSlowDishes = (request: SuggestionRequest, { week }: Asked): SuggestionRequest => ({ ...request, slowDishes: slowDishesIn(week.plan, week.recipeIds.length > 0 ? [6] : freeDays(week).slice(0, week.plan.dinners)) });

/** A week that has recipes is not filled, so nothing is put on its weekend. */
const dearerDishFor = (asked: Asked): string | undefined =>
  hasDearerWeekend(asked.week.plan) && asked.week.recipeIds.length === 0 ? weekendDish(withSlowDishes(requestWithout({ ...asked, week: withAnyPrice(asked.week), swappedOut: [...asked.swappedOut, ...(asked.notOnWeekend ?? [])] }), asked), freeDays(asked.week)) : undefined;

/** Planned at the prices of one store, the same as the shopping list will have. */
function planFor(asked: Asked): Plan {
  const { week, recipes } = asked;
  const request = { ...withSlowDishes(requestWithout(asked), asked), weekendDish: dearerDishFor(asked) };
  if (week.plan.priceLevel === "any") return planIn(request);
  const known = storeIn(week, { recipes });
  if (known || week.recipeIds.length > 0) return planIn(request, known ?? week.withoutStore);
  // With "cheapest" in the store that is cheapest without what is to be used up, since the week may only cost a little more than that.
  // The wishes come after the price, so they do not choose the store either.
  // The lowest sum of a whole week takes long to find, and by price is near enough to choose a store.
  const store = storeForEmpty({ week, recipes, planIn: (each) => planIn({ ...request, styles: noWishes, slowDishes: undefined, ...(week.plan.priceLevel === "cheapest" && { useUp: [] }), priceLevel: "budget", budget: undefined }, each).week });
  const plan = planIn(request, store ?? week.withoutStore);
  // Rare. Then the week is planned for the store that the list will have.
  const listStore = storeIn({ ...week, recipeIds: plan.week }, { recipes });
  return listStore === store ? plan : planIn(request, listStore ?? week.withoutStore);
}

interface Suggested {
  readonly suggestion: Suggestion;
  /** The recipes for the week. None when there is no week that follows the choices. */
  readonly weekIds: readonly string[];
  /** The one of them that is for the weekend, when it may cost more. */
  readonly dearerDish: string | undefined;
}

export function suggestionFor(asked: Asked): Suggested {
  const { name, week, seed, seenWeeks = [] } = asked;
  const { request, week: weekIds, others } = planFor(asked);
  const count = weekIds.length + others.length;
  const places = new Map(request.recipes.map((recipe) => [recipe.id, recipe.weeksAgo ? 2 : Number(recipe.isReserve)]));
  const placeOf = (id: string) => places.get(id) ?? 0;
  // A week that has recipes is not filled, so nothing from the reserve is needed before the others.
  const suggested = week.recipeIds.length === 0 ? [...weekIds, ...others] : usingUpFirst([...weekIds, ...others].toSorted((a, b) => placeOf(a) - placeOf(b)), request, week.recipeIds);
  const all = [...new Set([...week.recipeIds, ...suggested])];
  const shown = count < fewestPromised ? all : withSlowShown(all, Math.max(count, week.recipeIds.length), { ...week, recipes: asked.recipes });
  // When the price does not matter, the week is planned without a store.
  const store = request.store ?? storeIn({ ...week, recipeIds: week.recipeIds.length > 0 ? week.recipeIds : weekIds }, { recipes: asked.recipes });
  return { suggestion: { week: name, choices: choicesOf(week), seed, recipeIds: request.priceLevel === "any" ? shown : usingUpFirst(cheapestFirst(shown, request), request, week.recipeIds.length > 0 ? week.recipeIds : weekIds), count, storeId: store?.storeId, seenWeeks }, weekIds, dearerDish: request.weekendDish };
}

/** The id of the recipe to change to. undefined when there is none. */
export function replacementIn({ recipeId, suggestion, ...asked }: Omit<Asked, "name"> & { readonly recipeId: string; readonly suggestion: Pick<Suggestion, "recipeIds" | "storeId"> }): string | undefined {
  const { week } = asked;
  const { recipeIds } = week;
  const dearerDish = dearerDishIn(week.plan, week);
  const mayCostMore = dearerDish === recipeId;
  const store = storeIn(week, { recipes: asked.recipes, suggestion }) ?? week.withoutStore;
  return replacementFor({ ...requestFor({ ...asked, week: mayCostMore ? withAnyPrice(week) : week }), store, weekendDish: dearerDish }, { recipeId, isInWeek: recipeIds.includes(recipeId), taken: [...suggestion.recipeIds, ...recipeIds, ...asked.swappedOut], isSlowWanted: isSlowWanted(recipeId, week, asked.recipes) });
}
