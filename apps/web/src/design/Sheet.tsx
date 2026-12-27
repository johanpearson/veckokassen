import { type ReactNode, type RefObject, useEffect, useId } from "react";
import { sheetTexts } from "./sheet.texts";

interface SheetProps {
  /** Open it with showModal. */
  ref: RefObject<HTMLDialogElement | null>;
  title: string;
  /** Rows with links and buttons. */
  children: ReactNode;
  onClose?: () => void;
}

/** Choices that come up from the bottom. Closes with the button, Escape and a press outside. */
export function Sheet({ ref, title, children, onClose }: SheetProps) {
  const id = useId();
  const close = () => ref.current?.close();
  useEffect(() => {
    const sheet = ref.current;
    /** The sheet itself is only pressed outside its content. */
    const closeOutside = ({ target }: MouseEvent) => {
      if (target === sheet) sheet?.close();
    };
    sheet?.addEventListener("click", closeOutside);
    return () => sheet?.removeEventListener("click", closeOutside);
  }, [ref]);
  return (
    <dialog ref={ref} className="sheet" aria-labelledby={id} onClose={onClose}>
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
