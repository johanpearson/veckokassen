import { correctPriceTexts } from "./correct-price.texts";
import type { ListRow } from "./list-rows";
import { shoppingTexts } from "./shopping.texts";

type Rows = readonly Pick<ListRow, "item">[];

const list = new Intl.ListFormat("sv-SE");
const onlyOne = ([first, ...others]: Rows) => (others.length === 0 ? first?.item : undefined);

/** When the list asks about several wares at once. */
export const atHomeTexts = {
  title: "Brukar finnas hemma",
  /** "3 varor brukar ni ha hemma: ris, salt och svartpeppar" */
  ask: (rows: Rows) => {
    const only = onlyOne(rows);
    return only ? `${correctPriceTexts.wareName(only)} brukar ni ha hemma` : `${rows.length} varor brukar ni ha hemma: ${list.format(rows.map(({ item }) => item.name))}`;
  },
  notNow: "Inte nu",
  areAtHome: (rows: Rows) => {
    const only = onlyOne(rows);
    return only ? shoppingTexts.isAtHome(only) : `${rows.length} varor finns hemma`;
  },
};
