import { useRef } from "react";
import { Sheet } from "../components/Sheet";

interface RowsSheetSampleProps {
  button: string;
  title: string;
  names: readonly string[];
}

/** Every row closes the sheet. */
export function RowsSheetSample({ button, title, names }: RowsSheetSampleProps) {
  const sheet = useRef<HTMLDialogElement>(null);
  return (
    <>
      <button type="button" className="sample-button" aria-haspopup="dialog" onClick={() => sheet.current?.showModal()}>
        {button}
      </button>
      <Sheet ref={sheet} title={title}>
        <ul className="sample-rows">
          {names.map((name) => (
            <li key={name}>
              <button type="button" onClick={() => sheet.current?.close()}>
                {name}
              </button>
            </li>
          ))}
        </ul>
      </Sheet>
    </>
  );
}
