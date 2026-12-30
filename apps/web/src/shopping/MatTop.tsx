import type { ShoppingItem } from "@veckokassen/domain";
import { budgetLeft } from "./budget-left";
import type { PriceSource } from "./list-stores";
import type { FetchedList } from "./phone-list";
import { ShoppingTop } from "./ShoppingTop";
import type { Sum } from "./SumSheet";
import { useChoosingStore } from "./use-choosing-store";

interface MatTopProps extends Pick<Sum, "cost" | "choice"> {
  week: string;
  /** Whose prices the list shows. */
  store: PriceSource;
  list: FetchedList | undefined;
  wholeWeek: readonly ShoppingItem[];
}

export function MatTop({ week, list, wholeWeek, cost, choice, store }: MatTopProps) {
  const choosing = useChoosingStore(week);
  return <ShoppingTop cost={cost} budget={budgetLeft(list ?? {}, { wholeWeek, store })} choice={choice} choosing={choosing} />;
}
