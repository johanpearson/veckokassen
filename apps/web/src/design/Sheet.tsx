import { type ReactNode, type RefObject, useId } from "react";
import { sheetTexts } from "./sheet.texts";
import { useClosing } from "./use-closing";

interface SheetProps {
  /** Open it with showModal. */
  ref: RefObject<HTMLDialogElement | null>;
  title: string;
  /** Rows with links and buttons. */
  children: ReactNode;
  onClose?: () => void;
  /** Stays open meanwhile. */
  isBusy?: boolean;
}

/** Choices that come up from the bottom. */
export function Sheet({ ref, title, children, onClose, isBusy = false }: SheetProps) {
  const id = useId();
  const { close, cancel } = useClosing(ref, isBusy);
  return (
    <dialog ref={ref} className="sheet" aria-labelledby={id} onCancel={cancel} onClose={onClose}>
      <div>
        <h2 id={id}>{title}</h2>
        {children}
        <button type="button" className="text-button" onClick={close}>
          {sheetTexts.close}
        </button>
      </div>
    </dialog>
  );
}
