import type { WatchedOffer } from "@veckokassen/domain";
import { type NearbyStore, storeName } from "@veckokassen/price-sources";

/** What is new in one store. */
export interface News {
  readonly store: Pick<NearbyStore, "chain" | "name">;
  readonly offers: readonly WatchedOffer[];
}

/** The services take 4096 bytes. */
const maxLength = 1000;
const shortened = (text: string) => (text.length > maxLength ? `${text.slice(0, maxLength)}…` : text);

/** Only wares and stores, since it goes through the browser's own service. */
export const noticeTexts = {
  title: "Nedsatt i era butiker",
  body: (news: readonly News[]) => shortened(news.map(({ store, offers }) => `${storeName(store)}: ${offers.map(({ ware }) => ware).join(", ")}`).join("\n")),
};
