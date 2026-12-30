import { ownWare, usuallyAtHome } from "@veckokassen/domain";
import { loadCodes } from "./barcodes";
import { loadHistory, loadMarks } from "./checked-items";
import { loadListPrices } from "./list-stores";
import { loadItems } from "./load-items";
import { isOnList } from "./on-list";
import { loadOwnItems } from "./own-items";
import { loadOwnLists } from "./own-lists";
import { type FetchedList, keepList, keepOwn, ownNow, phoneList, save } from "./phone-list";

type Fetched = "done" | "unreachable";

async function fetchOwn(): Promise<Fetched> {
  const [own, ownLists] = await Promise.all([loadOwnItems(), loadOwnLists()]);
  if (own === "unreachable" || ownLists === "unreachable") return "unreachable";
  keepOwn({ own, ownLists });
  return "done";
}

/** The list works without them, so nobody has to know when it fails. The phone keeps those it has. */
async function fetchCodes() {
  const codes = await loadCodes();
  if (codes) save({ codes });
}

/** For the recipes and for what the household has written on Mat. */
function waresIn({ items }: Pick<FetchedList, "items">) {
  const own = ownNow(phoneList()).filter(isOnList());
  return [...new Set([...items.map(({ name }) => name), ...own.map(({ text }) => ownWare(text).product.name)])];
}

/** The list works without it. Then the phone keeps what it has. */
async function loadUsual(week: string): Promise<Pick<FetchedList, "usuallyAtHome">> {
  const marks = await loadHistory();
  return { usuallyAtHome: marks ? usuallyAtHome({ marks, week }) : (phoneList().lists[week]?.usuallyAtHome ?? []) };
}

async function fetchList(week: string): Promise<Fetched> {
  const [items, marks, own, usual] = await Promise.all([loadItems(week), loadMarks(week), fetchOwn(), loadUsual(week)]);
  if (own !== "done") return own;
  if (items === "unreachable" || marks === "unreachable") return "unreachable";
  const list = { ...items, ...marks, ...usual };
  const { stores: before, withoutStore, fetchedAt = Date.now() } = phoneList().lists[week] ?? {};
  // Shown with the last prices meanwhile, so that the list never waits for them. It is as old as its prices.
  keepList(week, { fetchedAt, ...list, ...(before && { stores: before, withoutStore }) });
  const prices = await loadListPrices(week, waresIn(list));
  if (prices === "unreachable") return prices;
  keepList(week, { fetchedAt: Date.now(), ...list, ...prices });
  // Last, so that the prices never wait for them.
  await fetchCodes();
  return "done";
}

/** Fetches a week's list, or a part of it, to the phone. */
export function listFetchers(week: string) {
  /** When the phone has the list. */
  const keepInList = (change: Partial<FetchedList>) => {
    const list = phoneList().lists[week];
    if (list) keepList(week, { ...list, ...change });
  };
  return {
    fetchList: () => fetchList(week),
    /** For when nothing but the marks has changed. The recipes are much more to fetch. */
    fetchMarks: async (): Promise<Fetched> => {
      const marks = await loadMarks(week);
      if (marks === "unreachable") return marks;
      keepInList(marks);
      return "done";
    },
    /** For when only what the household has written has changed. It can be something that has no price yet. */
    fetchOwnAndPrices: async (): Promise<Fetched> => {
      const own = await fetchOwn();
      if (own !== "done") return own;
      const prices = await loadListPrices(week, waresIn(phoneList().lists[week] ?? { items: [] }));
      if (prices === "unreachable") return prices;
      keepInList(prices);
      return "done";
    },
  };
}
