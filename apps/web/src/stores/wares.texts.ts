import type { StoreProduct } from "@veckokassen/domain";
import { productName } from "./product-name";
import type { Link, WareLinks } from "./ware-links";

const decimal = new Intl.NumberFormat("sv-SE", { maximumFractionDigits: 1 });
const productText = ({ name, brand, amount, unit }: Pick<StoreProduct, "name" | "brand" | "amount" | "unit">) => [productName({ name, brand }), amount !== null && unit !== null && `${decimal.format(amount)} ${unit}`].filter(Boolean).join(", ");
const notLinked = (count: number) => (count === 0 ? "Inte vald, inga träffar" : `Inte vald, ${count} ${count === 1 ? "träff" : "träffar"}`);

export const waresTexts = {
  chooseFor: (ware: string) => `Rätt produkt för ${ware}`,
  inStores: "Varan i era butiker",
  loading: "Hämtar varorna.",
  unreachable: "Vi når inte varorna. Kontrollera nätet och försök igen.",
  notSearched: "Varan är inte sökt i era butiker än. Det sker av sig själv en kväll.",
  aboutPrice: "Butikens pris för ett nytt val kommer när priserna hämtas nästa gång.",
  product: ({ product: linked, hits: found }: Link) => {
    if (linked) return productText(linked);
    return linked === null ? "Finns inte" : notLinked(found.length);
  },
  automatic: "Vald av appen",
  hit: productText,
  right: "Rätt",
  rightFor: ({ ware }: WareLinks) => `Rätt: ${ware}`,
  change: "Ändra",
  changeFor: ({ ware }: WareLinks) => `Ändra: ${ware}`,
  notLinked: "Inte vald",
  missing: "Finns inte i butiken",
  save: "Spara",
  cancel: "Avbryt",
  notSaved: "Det sparades inte. Kontrollera nätet och försök igen.",
};
