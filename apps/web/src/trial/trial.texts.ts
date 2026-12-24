import type { Chain } from "./chains";
import type { ChainTrial } from "./matches";
import type { Field } from "./trial-summary";
import type { Prices, Product, StoreTrial, TrialError } from "./try-primat";

const noRerun = "Kör inte provet igen, utan säg till Claude först.";
const errors: Record<TrialError, string> = {
  signedOut: "Vi känner inte igen din inloggning. Logga ut och logga in igen.",
  noHousehold: "Kontot hör inte till något hushåll.",
  noPlace: "Skriv en ort eller ett postnummer.",
  offline: "Mobilen har inget nät. Försök igen när det finns nät.",
  unknownPlace: "Primat hittar inte orten. Kontrollera stavningen eller skriv postnumret.",
  noKey: "Nyckeln saknas. Lägg den i Supabase som PRIMAT_API_KEY.",
  failed: `Vi fick inget svar. ${noRerun}`,
};

const chainNames: Record<Chain, string> = { ica: "ICA", citygross: "City Gross", lidl: "Lidl" };
const kronor = (price: number) => `${price.toLocaleString("sv-SE", { maximumFractionDigits: 2 })} kr`;

const multiText = (multi: Prices["multi"], condition = "") => multi && `${multi.quantity} för ${kronor(multi.price * multi.quantity)}${condition}`;
const offerTexts = (offer: Prices["offer"]) => [offer && offer.price !== null && `kampanjpris ${kronor(offer.price)}`, offer?.label && `kampanj "${offer.label}"`, offer?.normal && `ordinarie ${kronor(offer.normal)}`];

const fieldNames: Readonly<Record<Field, string>> = {
  regular: "pris",
  member: "kortpris",
  multi: "flerköp",
  memberMulti: "flerköp med kort",
  offer: "kampanj",
  offerNormal: "ordinarie pris vid kampanj",
  offerEnd: "slutdatum för kampanj",
  offerOnly: "bara kampanjpris",
  conditional: "lägsta pris som kräver kort eller flera",
  barcode: "streckkod",
  weight: "viktpris",
};

interface Counts {
  readonly certain: number;
  readonly unsure: number;
  readonly missing: number;
  readonly wrong: number;
}

export const trialTexts = {
  title: "Prova Primat",
  link: "Prova Primat",
  intro: "Provet söker 20 vanliga varor hos ICA, City Gross och Lidl nära dig. Det använder högst 480 av dagens 2 000 rader. Inget sparas.",
  place: "Ort eller postnummer",
  start: "Starta provet",
  running: (chain: Chain) => `Söker hos ${chainNames[chain]}. Varje butik tar ungefär en halv minut. Håll appen öppen.`,
  summary: "Resultat",
  copy: "Gå igenom varorna nedanför och tryck på Fel där appen har valt fel vara. Kopiera sedan texten i rutan och skicka den. Den försvinner när du lämnar sidan.",
  attribution: "Prisdata från primat.nu",
  errors,
  stoppedEarly: `Provet stoppades. ${noRerun}`,
  chain: (chain: Chain) => chainNames[chain],
  noStore: "Ingen butik nära orten.",
  wrong: "Fel",
  unsure: (hits: number) => (hits > 0 ? `Osäker, ${hits} ${hits === 1 ? "träff" : "träffar"}` : "Finns inte"),
  product: ({ name, brand, amount, unit }: Product) => [name, brand, `${amount?.toLocaleString("sv-SE")} ${unit}`].filter(Boolean).join(", "),
  prices: ({ regular, member, multi, memberMulti, offer }: Prices) =>
    [regular !== null && `Pris ${kronor(regular)}`, member !== null && `med kort ${kronor(member)}`, multiText(multi), multiText(memberMulti, " med kort"), ...offerTexts(offer)].filter(Boolean).join(", "),
  counts: ({ chain, store, calls }: ChainTrial, { certain, unsure, missing, wrong }: Counts) =>
    store
      ? `${chainNames[chain]} (${store.isWhole ? "hela sortimentet" : "mest erbjudanden"}): ${certain} säkra, ${unsure} osäkra, ${missing} finns inte, ${wrong} fel. ${calls} anrop`
      : `${chainNames[chain]}: ingen butik`,
  stopped: (chain: Chain, { status }: NonNullable<StoreTrial["stopped"]>) => `${chainNames[chain]}: stoppat ${status === null ? "utan läsbart svar" : `med svar ${status}`}`,
  usage: ({ rowsToday, rowsPerDay, expires }: NonNullable<StoreTrial["usage"]>, fetched: number) =>
    `Rader: provet hämtade ${fetched}, Primat räknar ${rowsToday} av ${rowsPerDay ?? "okänt antal"} i dag. Nyckeln ${expires === null ? "gäller tills vidare" : `slutar gälla ${expires.slice(0, 10)}`}`,
  notTried: (chain: Chain) => `${chainNames[chain]}: inte provad`,
  usedUp: (chain: Chain) => `${chainNames[chain]}: inga sökningar, eftersom dagens gräns för provet är nådd`,
  fields: (counts: Readonly<Record<Field, number>>) => `Så många rader har: ${Object.entries(counts).map(([field, count]) => `${fieldNames[field as Field]} ${count}`).join(", ")}`,
  units: (counts: string) => `Enheter: ${counts}`,
  noUnit: "saknas",
  labels: (labels: string) => `Kampanjtexter: ${labels}`,
};
