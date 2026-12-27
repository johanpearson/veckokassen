import { type Barcode, ownWare } from "@veckokassen/domain";
import { useState } from "react";
import type { CodeChange, KnownCodes } from "../shopping/barcodes";
import type { listRows, ListRow } from "../shopping/list-rows";
import { afterRead, type Question, type ScannedRow } from "./after-read";
import { buyer, type Buying } from "./buyer";
import { findWare } from "./find-ware";
import type { CameraProblem } from "./watch-camera";

/** What the sheet shows. */
export type Step = Question | { readonly kind: "camera" | CameraProblem };

export interface ScanProps extends Buying {
  /** The list, also what is at home. */
  rows: ReturnType<typeof listRows>;
  codes: KnownCodes;
  rowFor: (text: string) => ListRow;
  onRemember: (change: CodeChange) => void;
}

/** What someone has written that a code is, "2 knäckebröd". */
interface Written extends Pick<CodeChange, "code"> {
  readonly text: string;
}

/** From a barcode to a ware in the basket. */
export function useScanning({ rows, codes, rowFor, onRemember, ...buying }: ScanProps, close: () => void) {
  const [step, setStep] = useState<Step>();
  const buy = buyer(buying, ({ code }) => setStep({ kind: "unknown", code }));
  const buyRow = (scanned: Omit<ScannedRow, "kind">) => {
    close();
    buy(scanned);
  };
  const buyNew = ({ code, text }: Written) => {
    close();
    buy({ code, row: rowFor(text), before: "removed" });
  };
  const read = (barcode: Barcode) => {
    const next = afterRead(barcode, { codes, rows });
    if (next.kind === "onList") buyRow(next);
    else setStep(next);
  };
  const choose = ({ code, row }: Pick<ScannedRow, "code" | "row">) => {
    onRemember({ code, ware: row.item.name });
    buyRow({ code, row, before: "list" });
  };
  /** The amount is only for this time. */
  const write = ({ code, text }: Written) => {
    const ware = ownWare(text).product.name;
    onRemember({ code, ware });
    const found = findWare([ware], rows);
    if (found?.row) buyRow({ code, row: found.row, before: found.before });
    else buyNew({ code, text });
  };
  return { step, setStep, read, choose, write, buyNew };
}
