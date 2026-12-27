import { useSyncExternalStore } from "react";

// GitHub Pages gives all of an owner's projects the same storage, so the name must be ours alone.
const storageKey = "veckokassen-store-prices";
const listeners = new Set<() => void>();
const tell = () => {
  for (const listener of listeners) listener();
};

/** On the phone too, so that it is known at once, also without a network. */
export function keepStorePrices(isOn: boolean) {
  localStorage.setItem(storageKey, isOn ? "on" : "off");
  tell();
}
export const forgetStorePrices = () => localStorage.removeItem(storageKey);

function listen(listener: () => void) {
  listeners.add(listener);
  return () => void listeners.delete(listener);
}

/** Whether the household has the stores' prices, or only our own estimates. Only decides what is shown, since the database refuses the rest. true until this phone knows. */
export const useHasStorePrices = () => useSyncExternalStore(listen, () => localStorage.getItem(storageKey) !== "off");
