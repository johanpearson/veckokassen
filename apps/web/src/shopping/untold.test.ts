import { expect, test } from "vitest";
import type { OwnItem } from "./own-item";
import { untoldOn, withUntold, type Untold } from "./untold";

const item = (text: string, change: Partial<OwnItem> = {}): OwnItem => ({ id: text, listId: null, text, place: null, markedOn: null, ...change });
const milk = item("mjölk");
const basket = { place: "basket", markedOn: "2026-12-28" } as const;

/** What the person does on this phone, one thing at a time. null takes the ware off the list. */
function after(before: readonly OwnItem[], ...changes: readonly { readonly id: string; readonly item: OwnItem | null }[]) {
  let own = before;
  let untold: readonly Untold[] = [];
  for (const { id, item: changed } of changes) {
    untold = withUntold({ own, untold }, { id, item: changed ?? undefined });
    own = [...own.filter((other) => other.id !== id), ...(changed ? [changed] : [])];
  }
  return { own, untold };
}
const put = (changed: OwnItem) => ({ id: changed.id, item: changed });
const remove = ({ id }: OwnItem) => ({ id, item: null });
const texts = (now: ReturnType<typeof after>, listId?: string) => {
  const { added, removed } = untoldOn(now, listId);
  return { added: added.map(({ text }) => text), removed: removed.map(({ text }) => text) };
};
const nothing = { added: [], removed: [] };

test("BR-22-A det personen lägger till och tar bort räknas, för varje lista för sig", () => {
  const now = after([milk], put(item("kaffe")), put(item("plåster", { listId: "apoteket" })), remove(milk));
  expect(texts(now)).toEqual({ added: ["kaffe"], removed: ["mjölk"] });
  expect(texts(now, "apoteket")).toEqual({ added: ["plåster"], removed: [] });
});

test.each([
  ["en avbockning", after([milk], put({ ...milk, ...basket }))],
  ["något som har lagts till och tagits bort", after([], put(milk), remove(milk))],
  ["en borttagning som har ångrats", after([milk], remove(milk), put(milk))],
  ["en vara som lades till som köpt vid skanning", after([], put({ ...milk, ...basket }))],
  ["en skanning som har ångrats", after([], put({ ...milk, ...basket }), remove(milk))],
  ["något nytt som redan är köpt", after([], put(milk), put({ ...milk, ...basket }))],
])("BR-22-A %s räknas inte", (_, now) => expect(texts(now)).toEqual(nothing));

test("BR-22-A en ny vara som tas bort och ångras är fortfarande ny", () => {
  expect(texts(after([], put(milk), remove(milk), put(milk)))).toEqual({ added: ["mjölk"], removed: [] });
});

test("BR-22-A en ångrad borttagning räknas inte heller när varan har köpts och försvunnit", () => {
  const { untold } = after([milk], remove(milk), put(milk));
  expect(texts({ own: [], untold })).toEqual(nothing);
});

test("BR-22-A det som någon annan har tagit bort räknas inte", () => {
  const { untold } = after([], put(milk));
  expect(texts({ own: [], untold })).toEqual(nothing);
});
