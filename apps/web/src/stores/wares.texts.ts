import type { StoreProduct } from "@veckokassen/domain";
import type { Tab } from "./tab-of";
import type { Link, WareLinks } from "./ware-links";

const decimal = new Intl.NumberFormat("sv-SE", { maximumFractionDigits: 1 });
const productText = ({ name, brand, amount, unit }: Pick<StoreProduct, "name" | "brand" | "amount" | "unit">) => [name, brand, amount !== null && unit !== null && `${decimal.format(amount)} ${unit}`].filter(Boolean).join(", ");
const notLinked = (count: number) => (count === 0 ? "Inte kopplad, inga träffar" : `Inte kopplad, ${count} ${count === 1 ? "träff" : "träffar"}`);

export const waresTexts = {
  title: "Koppla varorna",
  back: "Våra butiker",
  intro: "Appen kopplar säkra träffar själv i butiker med hela sortimentet. Resten godkänner ni här, en gång per vara.",
  noStores: "Välj minst en butik först.",
  loading: "Hämtar varorna.",
  unreachable: "Vi når inte varorna. Kontrollera nätet och försök igen.",
  progress: ({ done, all }: { readonly done: number; readonly all: number }) => `${done} av ${all} sökningar är klara.`,
  aboutLimit: "Sökningen fortsätter av sig själv varje natt tills allt är sökt. Det kan ta några dagar. Du kan också söka nu.",
  search: "Sök varor",
  goOn: "Fortsätt söka",
  searching: "Söker. Håll sidan öppen. Du kan granska under tiden.",
  show: "Visa varor",
  tabs: { review: "Att granska", unlinked: "Ej kopplade", done: "Klara" } satisfies Record<Tab, string>,
  empty: {
    review: "Inget att granska just nu.",
    unlinked: "Alla varor som vi har sökt är kopplade eller väntar på granskning.",
    done: "Ingen vara är klar än.",
  } satisfies Record<Tab, string>,
  product: ({ product: linked, hits: found }: Link) => {
    if (linked) return productText(linked);
    return linked === null ? "Finns inte" : notLinked(found.length);
  },
  automatic: "Kopplad av appen",
  hit: productText,
  right: "Rätt",
  rightFor: ({ ware }: WareLinks) => `Rätt: ${ware}`,
  change: "Ändra",
  changeFor: ({ ware }: WareLinks) => `Ändra: ${ware}`,
  notLinked: "Inte kopplad",
  missing: "Finns inte i butiken",
  save: "Spara",
  cancel: "Avbryt",
  notSaved: "Det sparades inte. Kontrollera nätet och försök igen.",
};
