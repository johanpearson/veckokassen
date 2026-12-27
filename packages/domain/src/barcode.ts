export type Barcode =
  /** Without leading zeros, since the same code is written with 12 or 13 digits. */
  | { readonly kind: "product"; readonly code: string }
  /** Made in the store, most often for something that is weighed. In another store it can be another ware. */
  | { readonly kind: "storesOwn" };

/** 20-29, 02 and 04 in a code with 13 digits, and 0 and 2 in one with 8. */
const storesOwn = /^(?:2\d{12}|0[24]\d{11}|[02]\d{7})$/u;

/** undefined when it is no ware's barcode. The browser has already checked the last digit. */
export function readBarcode(text: string): Barcode | undefined {
  if (!/^(?:\d{8}|\d{12,13})$/u.test(text)) return undefined;
  if (storesOwn.test(text.length === 12 ? `0${text}` : text)) return { kind: "storesOwn" };
  const code = text.replace(/^0+/u, "");
  return code.length > 5 ? { kind: "product", code } : undefined;
}
