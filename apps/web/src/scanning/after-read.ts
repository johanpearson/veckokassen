import type { Barcode } from "@veckokassen/domain";
import type { KnownCodes } from "../shopping/barcodes";
import type { listRows, ListRow, Place } from "../shopping/list-rows";
import { findWare } from "./find-ware";

/** What to ask about a barcode that has been read. */
export type Question =
  | { readonly kind: "storesOwn" }
  | { readonly kind: "unknown"; readonly code: string }
  | { readonly kind: "notOnList"; readonly code: string; readonly ware: string };

/** A row on the list that the code is for. */
export interface ScannedRow {
  readonly kind: "onList";
  readonly code: string;
  readonly row: ListRow;
  /** Where the row goes back to if it is the wrong ware. */
  readonly before: Place;
}

interface Known {
  readonly codes: KnownCodes;
  readonly rows: ReturnType<typeof listRows>;
}

export function afterRead(barcode: Barcode, { codes, rows }: Known): Question | ScannedRow {
  if (barcode.kind === "storesOwn") return barcode;
  const { code } = barcode;
  const found = findWare(codes[code] ?? [], rows);
  if (!found) return { kind: "unknown", code };
  return found.row ? { kind: "onList", code, row: found.row, before: found.before } : { kind: "notOnList", code, ware: found.ware };
}
