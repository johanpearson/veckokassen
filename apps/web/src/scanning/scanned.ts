import type { NewPlace } from "../shopping/list-changes";
import type { ScannedRow } from "./after-read";

/** The ware that was scanned last, as it was before. */
export interface Scanned extends Pick<ScannedRow, "code" | "row"> {
  /** Where the row goes back to. */
  readonly before: NewPlace;
  /** The key of the row, which is no longer left to buy. */
  readonly gone: string;
}

/** The same ware read once more can still be undone, so it stays as it was before the first time. */
export const afterScan = (latest: Scanned | undefined, scanned: Scanned): Scanned => (scanned.row.isChecked && latest?.gone === scanned.gone ? { ...latest, code: scanned.code } : scanned);
