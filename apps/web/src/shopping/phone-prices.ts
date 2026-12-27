import { keyOf } from "../stores/store";
import type { ListPrices, ListStore, PriceSource } from "./list-stores";
import { keepList, phoneList } from "./phone-list";
import type { PaidPrice } from "./save-paid-price";

function changePrices(change: (prices: ListPrices) => Partial<ListPrices>) {
  for (const [week, list] of Object.entries(phoneList().lists)) if (list.stores) keepList(week, { ...list, ...change({ ...list, stores: list.stores }) });
}

/** When the household no longer has the stores' prices. Those that it has corrected are its own. */
export const forgetFetchedPrices = () => changePrices(({ stores }) => ({ stores: stores.map((store) => ({ ...store, prices: [] })) }));

/** The price holds in every week. */
export function keepPaidPrice({ ware, store, kronor }: PaidPrice) {
  const withPrice = (prices: ListStore["correctedPrices"] = {}) => {
    const { [ware]: _before, ...others } = prices;
    return kronor === undefined ? others : { ...others, [ware]: kronor };
  };
  if (store) {
    const inStore = (each: ListStore) => (keyOf(each) === keyOf(store) ? { ...each, correctedPrices: withPrice(each.correctedPrices) } : each);
    return changePrices(({ stores }) => ({ stores: stores.map(inStore) }));
  }
  const inAll = <Source extends PriceSource>(source: Source): Source => ({ ...source, householdPrices: withPrice(source.householdPrices) });
  changePrices(({ stores, withoutStore }) => ({ stores: stores.map(inAll), withoutStore: withoutStore && inAll(withoutStore) }));
}
