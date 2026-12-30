import { chainNames, storeName } from "@veckokassen/price-sources";
import type { Problem } from "./ask-primat";
import type { Store } from "./store";
import type { WareCount } from "./use-wares-to-review";
import { waresTexts } from "./wares.texts";

/** "28 december" */
const day = new Intl.DateTimeFormat("sv-SE", { day: "numeric", month: "long" });
const decimal = new Intl.NumberFormat("sv-SE", { maximumFractionDigits: 1 });

const problems: Record<Problem, string> = {
  off: "Ert hushåll har inte butikernas priser. Den som driver appen kan slå på dem.",
  signedOut: "Vi känner inte igen din inloggning. Logga ut och logga in igen.",
  noHousehold: "Kontot hör inte till något hushåll.",
  noPlace: "Skriv en ort eller ett postnummer.",
  unknownPlace: "Vi hittar inte orten. Kontrollera stavningen eller skriv postnumret.",
  noKey: "Nyckeln till Primat saknas. Se docs/SETUP.md.",
  refused: "Primat har sagt nej till våra frågor, så vi frågar inte mer. Den som sköter appen kan öppna igen, se docs/SETUP.md.",
  busy: "Någon söker redan. Vänta en minut och försök igen.",
  usedUp: "Dagens sökningar är slut. Sökningen fortsätter av sig själv en annan kväll.",
  failed: "Primat svarade inte som väntat. Det som hann bli klart är sparat. Försök igen om en stund.",
  offline: "Mobilen har inget nät. Försök igen när det finns nät.",
};

export const storesTexts = {
  title: "Våra butiker",
  family: "Hushåll",
  intro: "Kryssa i butikerna som ni kan handla i. Valen gäller hela hushållet.",
  place: "Ort eller postnummer",
  find: "Hitta butiker",
  finding: "Letar butiker.",
  found: (count: number) => (count === 0 ? "Vi hittar ingen ICA, City Gross, Lidl eller Coop där." : `${count} ${count === 1 ? "butik" : "butiker"} hittades.`),
  list: "Butiker",
  loading: "Hämtar butikerna.",
  unreachable: "Vi når inte butikerna. Kontrollera nätet och försök igen.",
  notSaved: "Valet sparades inte. Kontrollera nätet och försök igen.",
  about: ({ chain, km, isWhole }: Store) => [chainNames[chain], km !== undefined && `${decimal.format(km)} km`, isWhole ? "hela sortimentet" : "mest erbjudanden"].filter(Boolean).join(", "),
  pricesFetched: ({ pricesFetchedAt }: Store) => (pricesFetchedAt ? `Priser hämtade ${day.format(new Date(pricesFetchedAt))}` : "Inga priser hämtade än"),
  card: "Vi har medlemskort",
  cardIn: (store: Store) => `Vi har medlemskort i ${storeName(store)}`,
  toWares: waresTexts.title,
  chooseFirst: "Kryssa i en butik först.",
  toReview(count: WareCount) {
    if (count === undefined) return waresTexts.loading;
    if (count === "unreachable") return "Antalet gick inte att hämta.";
    return count === 0 ? waresTexts.empty.review : `${count} ${count === 1 ? "vara" : "varor"} att granska`;
  },
  attribution: "Prisdata från primat.nu",
  estimated: "Priserna är uppskattade",
  aboutEstimated: "Butikernas priser är inte påslagna för ert hushåll. Den som driver appen kan slå på dem.",
  problems,
};
