import type { StoreKey } from "@veckokassen/price-sources";
import { knowsHousehold } from "../account/forget-household";
import { isFromReceptApi } from "../recipes/receptapi";
import { allRecipes } from "../recipes/saved-recipes";
import { keyOf } from "../stores/store";
import { type PaidPrice, savePaidPrice } from "./save-paid-price";
import { saveWeekStore } from "./save-week-store";
import { itemsFor } from "../week/week-items";
import { weekTexts } from "../week/week.texts";
import { loadPlan } from "../week/week-plan";
import { loadDishes } from "../week/week-recipes";
import { loadMarks, saveMark } from "./checked-items";
import { type ListStore, loadListStores } from "./list-stores";
import { keepList, keepPaidPrice, phoneList, settle } from "./phone-list";

export type Outcome = "done" | "refused" | "unreachable";

let last: Promise<unknown> = Promise.resolve();
/** One thing at a time, or a list from before a change could arrive after it. */
function inTurn<T>(work: () => Promise<T>): Promise<T> {
  const result = last.then(work);
  last = result.catch(() => {});
  return result;
}

/** On a network that hangs, a new press joins the try that has not started yet, instead of waiting for one of its own. */
function shared(work: () => Promise<Outcome>) {
  let next: Promise<Outcome> | undefined;
  return () =>
    (next ??= inTurn(() => {
      next = undefined;
      return work();
    }));
}

async function sendAll(): Promise<Outcome> {
  if (phoneList().waiting.length > 0 && !(await knowsHousehold())) return "unreachable";
  let outcome: Outcome = "done";
  for (let mark = phoneList().waiting[0]; mark; mark = phoneList().waiting[0]) {
    const answer = await saveMark(mark);
    if (answer === "unreachable") return answer;
    if (answer === "refused") outcome = answer;
    settle(mark, answer === "saved");
  }
  return outcome;
}

/** Without what the household leaves out, since the list is for what is already chosen. */
async function loadItems(week: string) {
  const [dishes, plan, recipes] = await Promise.all([loadDishes(week), loadPlan(week), allRecipes.load()]);
  if (recipes === "unreachable") return recipes;
  if (dishes === "unreachable" || plan === "unreachable") return "unreachable";
  const chosen = dishes.flatMap(({ id, day }) => recipes.filter((recipe) => recipe.id === id).map((recipe) => ({ ...recipe, day })));
  const itemsFromDay = weekTexts.days.map((_, index) => itemsFor({ recipes, dishes, plan, firstDay: index + 1 }).items);
  return { ...itemsFor({ recipes, dishes, plan }), itemsFromDay, ...(plan.priceLevel === "budget" && { budget: plan.budget }), dishes: chosen, hasReceptApi: chosen.some(isFromReceptApi) };
}

async function fetchList(week: string): Promise<Outcome> {
  const [list, marks] = await Promise.all([loadItems(week), loadMarks(week)]);
  if (list === "unreachable" || marks === "unreachable") return "unreachable";
  const { stores: before, fetchedAt = Date.now() } = phoneList().lists[week] ?? {};
  // Shown with the last prices meanwhile, so that the list never waits for them. It is as old as its prices.
  keepList(week, { fetchedAt, ...list, ...marks, ...(before && { stores: before }) });
  const stores = await loadListStores(week, list.items.map(({ name }) => name));
  if (stores === "unreachable") return stores;
  keepList(week, { fetchedAt: Date.now(), ...list, ...marks, stores });
  return "done";
}

/** In turn, or a list from before the choice could arrive after it. false when it was not saved. */
export async function chooseStore(week: string, store: StoreKey): Promise<boolean> {
  // Known at once, but the turn can have to wait for a fetch that hangs.
  if (!navigator.onLine) return false;
  return inTurn(async () => {
    if (!(await saveWeekStore(week, store))) return false;
    const list = phoneList().lists[week];
    const withChoice = (each: ListStore) => ({ ...each, isForWeek: keyOf(each) === keyOf(store) });
    if (list?.stores) keepList(week, { ...list, stores: list.stores.map(withChoice) });
    return true;
  });
}

/** Does not wait for its turn, so that a fetch that hangs does not keep the person waiting. false when it was not saved. */
export async function correctPrice(paid: PaidPrice): Promise<boolean> {
  if (!navigator.onLine) return false;
  if (!(await savePaidPrice(paid))) return false;
  keepPaidPrice(paid);
  // Again after a fetch that has started, since its prices can be from before.
  void inTurn(async () => keepPaidPrice(paid));
  return true;
}

/** Sends the changes that the database does not have yet. */
export const sendWaiting = shared(sendAll);

export const listRefreshers = (week: string) => ({
  /** Sends first, so that the fetched list has the phone's own changes. */
  refreshList: shared(async () => {
    const sent = await sendAll();
    if (sent === "unreachable") return sent;
    const fetched = await fetchList(week);
    return fetched === "done" ? sent : fetched;
  }),
  /** For when nothing else has changed. The recipes are much more to fetch. */
  refreshChecked: shared(async () => {
    const marks = await loadMarks(week);
    if (marks === "unreachable") return marks;
    const list = phoneList().lists[week];
    if (list) keepList(week, { ...list, ...marks });
    return "done";
  }),
});

const events = ["online", "offline"];
export function onNetworkChange(work: () => void) {
  for (const event of events) addEventListener(event, work);
  return () => {
    for (const event of events) removeEventListener(event, work);
  };
}

/** For when the phone says that it has a network, but the network does not work. */
export function tryRegularly(work: () => void) {
  const timer = setInterval(work, 20_000);
  return () => clearInterval(timer);
}

/** Whatever screen is shown. Costs nothing when no change is waiting. */
export function keepSending() {
  const send = () => void sendWaiting();
  send();
  const stops = [onNetworkChange(send), tryRegularly(send)];
  return () => {
    for (const stop of stops) stop();
  };
}
