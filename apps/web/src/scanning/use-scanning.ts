import { type Barcode, ownWare } from "@veckokassen/domain";
import { useState } from "react";
import type { CodeChange, KnownCodes } from "../shopping/barcodes";
import { ifStillTrue } from "../shopping/latest-on-list";
import type { NewPlace } from "../shopping/list-changes";
import type { listRows, ListRow } from "../shopping/list-rows";
import type { PriceSource } from "../shopping/list-stores";
import { afterRead, type Question, type ScannedRow } from "./after-read";
import { findWare } from "./find-ware";
import { seenCodes } from "./seen-codes";
import type { CameraProblem } from "./watch-camera";

/** What the sheet shows. */
export type Step = Question | { readonly kind: "camera" | CameraProblem };

export interface ScanProps {
  /** Whose prices the list shows. */
  store: PriceSource;
  /** The list, also what is at home. */
  rows: ReturnType<typeof listRows>;
  codes: KnownCodes;
  rowFor: (text: string) => ListRow;
  onMove: (row: ListRow, place: NewPlace, store: PriceSource) => void;
  onRemember: (change: CodeChange) => void;
}

/** What someone has written that a code is, "2 knäckebröd". */
interface Written extends Pick<CodeChange, "code"> {
  readonly text: string;
}

/** The ware that was scanned last, as it was before. */
export interface Scanned extends Pick<ScannedRow, "code" | "row"> {
  /** Where the row goes back to. */
  readonly before: NewPlace;
  /** The key of the row, which is no longer left to buy. */
  readonly gone: string;
}

/** From barcodes to wares in the basket, one after the other. */
export function useScanning({ rows, codes, rowFor, onRemember, onMove, store }: ScanProps) {
  const [step, setStep] = useState<Step>();
  const [latest, setLatest] = useState<Scanned>();
  // Kept while a question is answered, since the ware is often still there after it.
  const [newIn, setNewIn] = useState(seenCodes);
  const scanOn = () => setStep({ kind: "camera" });
  const open = () => {
    setLatest(undefined);
    setNewIn(seenCodes);
    scanOn();
  };
  const buy = ({ code, row, before }: Omit<Scanned, "gone">) => {
    if (!row.isChecked) onMove(row, "basket", store);
    setLatest({ code, row, before, gone: row.key });
    scanOn();
  };
  const undo = ({ row, before }: Scanned) => {
    if (!row.isChecked) onMove(row, before, store);
    setLatest(undefined);
  };
  const putRight = (scanned: Scanned) => {
    undo(scanned);
    setStep({ kind: "unknown", code: scanned.code });
  };
  const buyNew = ({ code, text }: Written) => buy({ code, row: rowFor(text), before: "removed" });
  const read = (barcode: Barcode) => {
    const next = afterRead(barcode, { codes, rows });
    if (next.kind === "onList") buy(next);
    else setStep(next);
  };
  const choose = ({ code, row }: Pick<ScannedRow, "code" | "row">) => {
    onRemember({ code, ware: row.item.name });
    buy({ code, row, before: "list" });
  };
  /** The amount is only for this time. */
  const write = ({ code, text }: Written) => {
    const ware = ownWare(text).product.name;
    onRemember({ code, ware });
    const found = findWare([ware], rows);
    if (found?.row) buy({ code, row: found.row, before: found.before });
    else buyNew({ code, text });
  };
  return { step, setStep, latest: ifStillTrue(latest, rows.toBuy), newIn, open, scanOn, undo, putRight, read, choose, write, buyNew };
}
