import { forPortions, lunchboxesIn, portionsFor, shoppingList } from "@veckokassen/domain";
import { allRecipes } from "../recipes/saved-recipes";
import { loadPlan } from "../week/week-plan";
import { loadDishes } from "../week/week-recipes";
import { loadMarks, saveMark } from "./checked-items";
import { keepList, phoneList, settle } from "./phone-list";

export type Outcome = "done" | "refused" | "unreachable";

let last: Promise<unknown> = Promise.resolve();
/** One thing at a time, or a list from before a change could arrive after it. */
function inTurn(work: () => Promise<Outcome>): Promise<Outcome> {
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
  const chosen = recipes.filter(({ id }) => dishes.some((dish) => dish.id === id));
  const { inDish, withoutDish } = lunchboxesIn(plan.lunchboxes, dishes);
  const rows = chosen.flatMap((recipe) => forPortions(recipe, portionsFor(plan, inDish.get(recipe.id))).filter((row) => row.status === "clear"));
  return { items: shoppingList(rows), lunchboxesWithoutDish: withoutDish };
}

async function fetchList(week: string): Promise<Outcome> {
  const [list, marks] = await Promise.all([loadItems(week), loadMarks(week)]);
  if (list === "unreachable" || marks === "unreachable") return "unreachable";
  keepList(week, { fetchedAt: Date.now(), ...list, ...marks });
  return "done";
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
