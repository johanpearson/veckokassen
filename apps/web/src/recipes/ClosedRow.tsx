import { importedTexts } from "./imported.texts";
import type { IngredientDraft } from "./ingredient-draft";

interface ClosedRowProps {
  row: IngredientDraft;
  onOpen: () => void;
}

export function ClosedRow({ row, onOpen }: ClosedRowProps) {
  const isLeftOut = row.isSkipped && !row.isHeading;
  const text = row.isSkipped ? row.original : importedTexts.understood(row);
  const note = importedTexts.note(row);
  const action = row.isSkipped ? importedTexts.include : importedTexts.change;
  return (
    <>
      <div>
        {isLeftOut ? <s>{text}</s> : <span>{text}</span>}
        {note && <span className="support">{note}</span>}
      </div>
      <button type="button" className="text-button" aria-label={`${action}: ${row.original}`} onClick={onOpen}>
        {action}
      </button>
    </>
  );
}
