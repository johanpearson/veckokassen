import type { StorePurchase } from "@veckokassen/domain";
import { priceTexts } from "./price.texts";

const badges = { offer: { tone: "terracotta", text: priceTexts.offer }, corrected: { tone: "mist", text: priceTexts.corrected } } as const;

/** undefined when the number says it itself. */
export const badgeOf = ({ kind }: Pick<StorePurchase, "kind">) => (kind === "offer" || kind === "corrected" ? badges[kind] : undefined);
