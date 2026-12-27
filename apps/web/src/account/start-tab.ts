import { goTo, openAppAt } from "../navigation/navigation";
import { thisWeek } from "../week/iso-week";
import { shoppingUrl } from "../week/week-url";
import { type StartTab, startTabs } from "./profile";
import { signedInAccount } from "./supabase";

// GitHub Pages gives all of an owner's projects the same storage, so the name must be ours alone.
const storageKey = "veckokassen-start-tab";
const savedAs = (tab: StartTab) => `${signedInAccount()} ${tab}`;
const urlOf = (tab: StartTab) => (tab === "list" ? shoppingUrl(thisWeek()) : import.meta.env.BASE_URL);

/** On the phone too, so that the app opens there at once, also without a network. */
export const keepStartTab = (tab: StartTab) => localStorage.setItem(storageKey, savedAs(tab));
export const forgetStartTab = () => localStorage.removeItem(storageKey);

/** Only when the app was opened just now, not from a link. */
export const openStartTab = (tab: StartTab) => openAppAt(urlOf(tab));

/** Nothing until this phone knows what the account has chosen. */
export function openKeptStartTab() {
  const tab = startTabs.find((each) => localStorage.getItem(storageKey) === savedAs(each));
  if (tab) openStartTab(tab);
}

export const goToStartTab = (tab: StartTab) => goTo({ path: urlOf(tab), isTab: true });
