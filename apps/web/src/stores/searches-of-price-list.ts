import { estimatedWares } from "@veckokassen/domain";
import type { WareLinks } from "./ware-links";

/** How many searches are done, without those for the recipes, since nobody knows here how many they will be. */
export const searchesOfPriceList = (wares: readonly WareLinks[]) => wares.filter(({ ware }) => estimatedWares.includes(ware)).flatMap(({ links }) => links).length;
