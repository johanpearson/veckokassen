import type { ShoppingItem } from "./shopping-list.ts";
import { byName, measuredIn, neededIn, partToBuy, type Stock, stockedFor, sumOfKnown } from "./stock.ts";

/** Something on the list that can be taken from a ware at home. */
interface Taker {
  readonly name: string;
  /** Of the ware at home. */
  readonly index: number;
  /** In the unit that the ware at home has, for the week that is counted. */
  needed: number;
  /** What is left to buy of it that week. */
  part: number;
}

export type FromStock = { readonly taker: Taker; readonly amount: number } | undefined;

interface Need {
  /** undefined when nothing at home can be used for it. */
  readonly fromStock: FromStock;
}

const withKnown = (item: ShoppingItem, isKnown: (index: number) => boolean): ShoppingItem => ({ ...item, quantities: item.quantities.filter((_, index) => isKnown(index)) });

type Wares = ReturnType<typeof measuredIn>;

/** In the order that they take. */
function takersFrom(wares: Wares) {
  const takers: Taker[] = [];
  const takerFor = ({ name }: ShoppingItem, ware: Wares[number]): Taker => {
    const known = takers.find((taker) => taker.name === name);
    if (known) return known;
    const taker = { name, index: wares.indexOf(ware), needed: 0, part: 1 };
    takers.push(taker);
    takers.sort(byName);
    return taker;
  };
  return { takers, takerFor };
}

function addNeeds(dishes: readonly (readonly Need[])[], takers: readonly Taker[]) {
  for (const taker of takers) taker.needed = 0;
  for (const needs of dishes) for (const { fromStock } of needs) if (fromStock) fromStock.taker.needed += fromStock.amount;
}

/** Counts the part of each that is left to buy. */
function share(takers: readonly Taker[], wares: Wares) {
  const left = wares.map(({ quantity }) => quantity.amount);
  for (const taker of takers) {
    const there = left[taker.index] ?? 0;
    taker.part = taker.needed > 0 ? partToBuy(taker.needed, there) : 1;
    left[taker.index] = Math.max(0, there - taker.needed);
  }
}

/** The same as withoutStock, but for very many weeks. So the needs are added up in the same few takers each time. */
export function weekStock(stock: Stock = []) {
  const wares = measuredIn(stock);
  const { takers, takerFor } = takersFrom(wares);
  /** An item is two when only some of its amounts can be converted. */
  const splitFor = (item: ShoppingItem): readonly (Need & { readonly item: ShoppingItem })[] => {
    const ware = stockedFor(item, wares);
    const needs = ware ? neededIn(ware.quantity.unit, item) : [];
    const amount = sumOfKnown(needs);
    if (!ware || amount === 0) return [{ item, fromStock: undefined }];
    const known = { item: withKnown(item, (index) => needs[index] !== undefined), fromStock: { taker: takerFor(item, ware), amount } };
    return needs.includes(undefined) ? [known, { item: withKnown(item, (index) => needs[index] === undefined), fromStock: undefined }] : [known];
  };
  /** Before the needs of a week are added. */
  const takeFor = (dishes: readonly (readonly Need[])[]) => {
    addNeeds(dishes, takers);
    share(takers, wares);
  };
  return { splitFor, takeFor };
}
