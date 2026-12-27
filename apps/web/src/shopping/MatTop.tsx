import type { ShoppingItem } from "@veckokassen/domain";
import { budgetLeft } from "./budget-left";
import type { FetchedList } from "./phone-list";
import { ShoppingTop } from "./ShoppingTop";
import type { Sum } from "./SumSheet";
import { useChoosingStore } from "./use-choosing-store";

interface MatTopProps extends Pick<Sum, "cost" | "choice"> {
  week: string;
  list: FetchedList | undefined;
  wholeWeek: readonly ShoppingItem[];
}

export function MatTop({ week, list, wholeWeek, cost, choice }: MatTopProps) {
  const choosing = useChoosingStore(week);
  return <ShoppingTop cost={cost} budgetLeft={budgetLeft(list, { wholeWeek, store: choice?.store })} choice={choice} choosing={choosing} />;
}
