import type { StoreProduct } from "@veckokassen/domain";
import { expect, test } from "vitest";
import type { Link } from "../stores/ware-links";
import { brandsOf } from "./brands-of";
import { shownWares } from "./shown-wares";

const product = (brand: string | null): StoreProduct => ({ id: `${brand}`, gtin: null, name: "Kaffe", brand, amount: 450, unit: "g", isForSale: true });
const link = (part: Partial<Link>): Link => ({ store: { chain: "ica", storeId: "1", name: "ICA Exempel" }, hits: [product("Exempelrost")], isReviewed: true, isAutomatic: false, product: product("Exempelrost"), ...part });
const statusWith = (links: readonly Link[], stores = links.length) => shownWares([{ ware: "kaffe", onlyBrand: null }], { wares: [{ ware: "kaffe", links }], stores, offers: [] })[0]?.status;

test.each<[string, string, readonly Link[], number?]>([
  ["är kopplad i alla butiker", "noOffer", [link({})]],
  ["är kopplad av appen", "noOffer", [link({ isReviewed: false, isAutomatic: true })]],
  ["inte är sökt i alla butiker", "notSearched", [link({})], 2],
  ["har träffar som ingen har valt bland", "notLinked", [link({}), link({ isReviewed: false, product: undefined })]],
  ["har ett förslag som ingen har godkänt", "notLinked", [link({ isReviewed: false })]],
  ["inte gav någon träff", "missing", [link({ isReviewed: false, hits: [], product: undefined })]],
  ["inte finns enligt hushållet", "missing", [link({ product: null })]],
  ["finns i en av butikerna", "noOffer", [link({}), link({ product: null })]],
])("BR-18-C en bevakad vara som %s är %s", (_, status, links, stores) => {
  expect(statusWith(links, stores)).toBe(status);
});

test("BR-18-C varje märke går att välja en gång, även det valda när det inte längre finns", () => {
  const links = [link({ hits: [product("Exempelrost"), product("ANNAT"), product(null)] }), link({ hits: [product("exempelrost")] })];
  expect(brandsOf({ links, onlyBrand: "Zoega Exempel" })).toEqual(["ANNAT", "exempelrost", "Zoega Exempel"]);
  // As the household chose it, or the menu would not show it as chosen.
  expect(brandsOf({ links, onlyBrand: "Annat" })).toEqual(["Annat", "exempelrost"]);
});
