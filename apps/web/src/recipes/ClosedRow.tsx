import { importedTexts } from "./imported.texts";
import type { IngredientDraft } from "./ingredient-draft";
import { RowText } from "./RowText";

interface ClosedRowProps {
  row: IngredientDraft;
  onOpen: () => void;
}

export function ClosedRow({ row, onOpen }: ClosedRowProps) {
  const note = importedTexts.note(row);
  const action = row.isSkipped ? importedTexts.include : importedTexts.change;
  return (
    <>
      <div>
        <RowText row={row} />
        {note && <span className="support">{note}</span>}
      </div>
      <button type="button" className="text-button" aria-label={`${action}: ${row.original}`} onClick={onOpen}>
        {action}
      </button>
    </>
  );
}
