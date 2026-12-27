import type { StoreKey } from "@veckokassen/price-sources";
import { knowsHousehold } from "../account/forget-household";
import { keyOf } from "../stores/store";
import { type PaidPrice, savePaidPrice } from "./save-paid-price";
import { saveWeekStore } from "./save-week-store";
import { saveMark } from "./checked-items";
import { listFetchers } from "./fetch-list";
import { settleCode } from "./phone-codes";
import { saveCode } from "./save-code";
import type { ListStore } from "./list-stores";
import { saveOwnChange } from "./own-items";
import { saveListChange } from "./own-lists";
import { hasWaiting, keepList, phoneList, settle, settleList, settleOwn } from "./phone-list";
import { keepPaidPrice } from "./phone-prices";
import type { Answer } from "./send-change";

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

interface Queue<T> {
  readonly next: () => T | undefined;
  readonly send: (change: T) => Promise<Answer>;
  readonly settle: (change: T, isSaved: boolean) => void;
}
async function sendQueue<T>({ next, send, settle: settleOne }: Queue<T>): Promise<Outcome> {
  let outcome: Outcome = "done";
  for (let change = next(); change; change = next()) {
    const answer = await send(change);
    if (answer === "unreachable") return answer;
    if (answer === "refused") outcome = answer;
    settleOne(change, answer === "saved");
  }
  return outcome;
}

/** Something can be written on a new list while the others are being sent. It is sent the next time, after its list. */
function nextOwn() {
  const { waitingOwn = [], waitingLists = [] } = phoneList();
  return waitingOwn.find(({ item }) => !waitingLists.some(({ id }) => id === item?.listId));
}

/** The lists first, since what is written on a new one needs it. */
const queues = [
  () => sendQueue({ next: () => phoneList().waitingLists?.[0], send: saveListChange, settle: settleList }),
  () => sendQueue({ next: nextOwn, send: saveOwnChange, settle: settleOwn }),
  () => sendQueue({ next: () => phoneList().waiting[0], send: saveMark, settle }),
  () => sendQueue({ next: () => phoneList().waitingCodes?.[0], send: saveCode, settle: settleCode }),
];
async function sendAll(): Promise<Outcome> {
  if (hasWaiting() && !(await knowsHousehold())) return "unreachable";
  let outcome: Outcome = "done";
  for (const send of queues) {
    const sent = await send();
    if (sent === "unreachable") return sent;
    if (sent === "refused") outcome = sent;
  }
  return outcome;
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

export function listRefreshers(week: string) {
  const { fetchList, fetchMarks, fetchOwnAndPrices } = listFetchers(week);
  return {
    /** Sends first, so that the fetched list has the phone's own changes. */
    refreshList: shared(async () => {
      const sent = await sendAll();
      if (sent === "unreachable") return sent;
      const fetched = await fetchList();
      return fetched === "done" ? sent : fetched;
    }),
    refreshChecked: shared(fetchMarks),
    refreshOwn: shared(fetchOwnAndPrices),
  };
}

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
