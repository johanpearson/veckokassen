import { X } from "lucide-react";
import { type ReactNode, type RefObject, type SyntheticEvent, useId } from "react";
import { sheetTexts } from "../design/sheet.texts";
import { useClosing } from "../design/use-closing";
import "./Sheet.css";
import "./Surface.css";
import { type Drop, useDrag } from "./use-drag";

interface SheetProps {
  /** Open it with showModal. */
  ref: RefObject<HTMLDialogElement | null>;
  title: string;
  /** The id of a text that explains the title. */
  describedBy?: string;
  /** Rows with links and buttons. */
  children: ReactNode;
  onClose?: () => void;
  /** Stays open meanwhile. */
  isBusy?: boolean;
}

/** Far enough, or a quick flick. */
const isDraggedAway = ({ offset, speed }: Drop) => offset > 96 || (offset > 24 && speed > 0.4);

/** React also tells a sheet about a question that is opened inside it. */
const isItsOwn = ({ target, currentTarget }: SyntheticEvent) => target === currentTarget;

/** Choices that come up from the bottom. Dragged down by its top, so that the content under it can scroll. */
export function Sheet({ ref, title, describedBy, children, onClose, isBusy = false }: SheetProps) {
  const id = useId();
  const { close, cancel } = useClosing(ref, isBusy);
  const { offset, handlers } = useDrag({
    axis: "y",
    canStart: () => !isBusy,
    onDrop: (drop) => {
      if (isDraggedAway(drop)) close();
    },
  });
  const down = Math.max(0, offset);
  return (
    <dialog
      ref={ref}
      className="sheet surface-glass"
      aria-labelledby={id}
      aria-describedby={describedBy}
      // Without it, the browser closes the dialog itself after a few Escapes.
      closedby={isBusy ? "none" : undefined}
      style={down > 0 ? { translate: `0 ${down}px`, transition: "none" } : undefined}
      onCancel={(event) => isItsOwn(event) && cancel(event)}
      onClose={(event) => isItsOwn(event) && onClose?.()}
    >
      <div className="sheet-top" {...handlers}>
        <h2 id={id}>{title}</h2>
      </div>
      <div className="sheet-content">{children}</div>
      {/* Last in the code, so that the content gets the focus first. */}
      <button type="button" className="sheet-close" aria-label={sheetTexts.close} onClick={close}>
        <X aria-hidden="true" />
      </button>
    </dialog>
  );
}
