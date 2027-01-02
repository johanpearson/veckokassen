import { useSyncExternalStore } from "react";

export const looks = ["phone", "light", "dark"] as const;
export type Look = (typeof looks)[number];

// GitHub Pages gives all of an owner's projects the same storage, so the name must be ours alone. The script in index.html has the same names.
const storageKey = "veckokassen-look";
const changed = "veckokassen-look";

/** For this phone and not the account, so it stays after signing out. The script in index.html shows it. */
export function chooseLook(look: Look) {
  if (look === "phone") localStorage.removeItem(storageKey);
  else localStorage.setItem(storageKey, look);
  dispatchEvent(new Event(changed));
}

function listen(listener: () => void) {
  const events = [changed, "storage"];
  for (const event of events) addEventListener(event, listener);
  return () => {
    for (const event of events) removeEventListener(event, listener);
  };
}

export const useLook = () => useSyncExternalStore(listen, () => looks.find((look) => look === localStorage.getItem(storageKey)) ?? "phone");
