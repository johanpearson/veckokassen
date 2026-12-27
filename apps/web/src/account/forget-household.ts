import { closePhoneList, forgetPhoneList } from "../shopping/phone-list";
import { forgetSwappedOut } from "../week/swapped-out";
import { type Household, loadHousehold } from "./household";
import { forgetStartTab } from "./start-tab";
import { forgetStorePrices } from "./store-prices";

// GitHub Pages gives all of an owner's projects the same storage, so the name must be ours alone.
const storageKey = "veckokassen-household";

/** Everything on the phone that comes from the household. */
export function forgetHousehold() {
  forgetPhoneList();
  forgetSwappedOut();
  forgetStartTab();
  forgetStorePrices();
  localStorage.removeItem(storageKey);
}

/** Since the app was opened. */
let isKnown = false;

/** Forgets the household that the phone had, if the account is no longer in it. true when it did. */
export function forgetFormerHousehold(household: Household): boolean {
  if (household.kind === "loading" || household.kind === "unreachable") return false;
  const id = household.kind === "found" ? household.id : null;
  isKnown = true;
  const before = localStorage.getItem(storageKey);
  const isFormer = before !== null && before !== id;
  // Phones can have a list from before the household was saved with it.
  if (isFormer || id === null) forgetHousehold();
  if (id === null) closePhoneList();
  else localStorage.setItem(storageKey, id);
  return isFormer;
}

/** Before anything that waits on the phone is sent, or it could end up in another household. false when we cannot find out. */
export async function knowsHousehold(): Promise<boolean> {
  if (!isKnown && forgetFormerHousehold(await loadHousehold())) location.reload();
  return isKnown;
}
