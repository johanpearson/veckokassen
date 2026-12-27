import type { StoreProduct, WareOnShelf } from "./suggested-product.ts";

/** The wares that have the product on their shelf, whatever it is called. */
export const shelvesOf = ({ category: shelf }: Pick<StoreProduct, "category">, linked: readonly WareOnShelf[]): string[] => linked.filter(({ category }) => category === shelf).map(({ ware }) => ware);
