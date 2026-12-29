import { type OftenBought, type WatchedOffer, weeksCounted } from "@veckokassen/domain";
import { storeName } from "@veckokassen/price-sources";
import { kronorText } from "../recipes/price.texts";
import { correctPriceTexts } from "../shopping/correct-price.texts";
import { waresTexts } from "../stores/wares.texts";
import type { Status } from "./shown-wares";
import type { StoreOffers } from "./store-offers";
import type { Saved, WatchedWare } from "./watched-wares";

type Store = StoreOffers["store"];
type Named = Pick<WatchedWare, "ware">;

const wareName = ({ ware }: Named) => correctPriceTexts.wareName({ name: ware });
/** "49 kr" or "2 för 89 kr" */
const price = ({ kronor, terms: { count } }: WatchedOffer) => (count > 1 ? `${count} för ${kronorText(kronor)}` : kronorText(kronor));
/** After what is said about the offer. */
const card = ({ terms: { needsCard } }: WatchedOffer) => (needsCard ? ". Kräver kort." : "");

export const watchedTexts = {
  title: "Köper ofta",
  about: "Få veta när en vara är nedsatt",
  back: "Hushåll",
  intro: "Du får veta när de är nedsatta i era butiker.",
  loading: "Hämtar varorna.",
  unreachable: "Vi når inte varorna. Kontrollera nätet och försök igen.",
  empty: "Ni bevakar inget än.",
  noStores: "Välj era butiker först, så kan vi se vad som är nedsatt.",
  toStores: "Våra butiker",
  list: "Varor ni bevakar",
  wareName,
  brand: ({ onlyBrand }: Pick<WatchedWare, "onlyBrand">) => (onlyBrand === null ? "Alla märken" : `Bara ${onlyBrand}`),
  offer: (store: Store, offer: WatchedOffer) => `Extrapris på ${storeName(store)}, ${price(offer)}${card(offer)}`,
  statuses: {
    notSearched: "Inte sökt i alla era butiker än",
    missing: "Finns inte i era butiker",
    notLinked: "Välj rätt vara i butiken",
    noOffer: "Ingen kampanj just nu",
  } satisfies Record<Status, string>,
  isOnList: "Ligger på listan",
  putFor: ({ ware }: Named) => `Lägg på listan: ${ware}`,
  change: ({ ware }: Named) => `Ändra ${ware}`,
  chooseBrand: "Märke",
  inStores: "Varan i era butiker",
  stop: "Sluta bevaka",
  stopped: (ware: Named) => `${wareName(ware)} bevakas inte längre`,
  field: "Vara att bevaka",
  watch: "Bevaka",
  watched: (ware: Named) => `${wareName(ware)} bevakas`,
  suggested: "Ni köper ofta de här också",
  bought: ({ weeks }: OftenBought) => `Köpt ${weeks} av de senaste ${weeksCounted} veckorna`,
  watchFor: ({ ware }: Named) => `Bevaka: ${ware}`,
  decline: "Nej tack",
  declineFor: ({ ware }: Named) => `Nej tack: ${ware}`,
  declined: (ware: Named) => `${wareName(ware)} föreslås inte igen`,
  search: "Sök i butikerna",
  searching: "Söker i era butiker.",
  problems: {
    full: "Ni kan bevaka högst 30 varor. Sluta bevaka någon först.",
    failed: "Det sparades inte. Kontrollera nätet och försök igen.",
  } satisfies Record<Exclude<Saved, "saved">, string>,
  /** In the list's menu. */
  watchPrice: "Bevaka priset",
  aboutWatchPrice: "Läggs under Köper ofta",
  willTell: ({ ware }: Named) => `Ni får se på Hem när ${ware} är nedsatt`,
  onOfferIn: (store: Store) => `Nedsatt på ${storeName(store)}`,
  product: (offer: WatchedOffer) => `${waresTexts.hit(offer.product)}${card(offer)}`,
  price,
};
