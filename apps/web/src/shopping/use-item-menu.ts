import { useState } from "react";
import type { ItemToBuy } from "./by-place";

/** The ware whose menu is open, as the list is now, since someone else can change it meanwhile. It stays until it is closed, also when the ware is gone. */
export function useItemMenu(toBuy: readonly ItemToBuy[]) {
  const [opened, setOpened] = useState<ItemToBuy>();
  const menu = toBuy.find(({ item }) => item.name === opened?.item.name) ?? opened;
  return { menu, openMenu: setOpened, closeMenu: () => setOpened(undefined) };
}
