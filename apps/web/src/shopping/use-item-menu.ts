import { useState } from "react";
import type { ListRow } from "./list-rows";

/** The ware whose menu is open, as the list is now, since someone else can change it meanwhile. It stays until it is closed, also when the ware is gone. */
export function useItemMenu(toBuy: readonly ListRow[]) {
  const [opened, setOpened] = useState<ListRow>();
  const menu = toBuy.find(({ item }) => item.name === opened?.item.name) ?? opened;
  return { menu, openMenu: setOpened, closeMenu: () => setOpened(undefined) };
}
