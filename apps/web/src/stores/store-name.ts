import type { Chain, NearbyStore } from "@veckokassen/price-sources";

export const chainNames: Record<Chain, string> = { ica: "ICA", citygross: "City Gross", lidl: "Lidl", coop: "Coop" };

/** With the chain, since Primat calls some stores only by their town. Used where the name is shown, so that stores that are already saved are right too. */
export function storeName({ chain, name }: Pick<NearbyStore, "chain" | "name">): string {
  const chainName = chainNames[chain];
  return new RegExp(`(?<!\\p{L})${chainName}(?!\\p{L})`, "iu").test(name) ? name : `${chainName} ${name}`;
}
