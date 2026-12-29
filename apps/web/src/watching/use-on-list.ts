import { useShoppingList } from "../shopping/use-shopping-list";
import { thisWeek } from "../week/iso-week";

export interface OnList {
  /** Left to buy. */
  readonly isOnList: boolean;
  readonly canPut: boolean;
}

/** Whether each ware is on Mat, which follows what the household does. */
export function useOnList(): (ware: string) => OnList {
  const { list, outcome, toBuy } = useShoppingList(thisWeek());
  // Before the answer nobody knows what is on it, and the ware could get two rows.
  const isKnown = list !== undefined || outcome !== undefined;
  return (ware) => {
    const isOnList = toBuy.some(({ item, isChecked }) => !isChecked && item.name === ware);
    return { isOnList, canPut: isKnown && !isOnList };
  };
}
