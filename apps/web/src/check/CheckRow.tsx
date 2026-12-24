import { checkTexts } from "./check.texts";
import type { CheckedRow } from "./rows-to-check";

interface CheckRowProps {
  row: CheckedRow;
  onToggle: () => void;
}

/** The row as written, and below it how it was read. A heading is only written once. */
export function CheckRow({ row, onToggle }: CheckRowProps) {
  const { original, interpretation, isWrong, isHeading } = row;
  if (!interpretation) {
    return (
      <li>
        {original}
        <span className="unsure">{checkTexts.unsure}</span>
      </li>
    );
  }
  const { quantity, item, notes } = interpretation;
  return (
    <li className="closed-row">
      <div>
        {!isHeading && <span className="support">{original}</span>}
        <strong>{`${quantity} ${item}`.trim()}</strong>
        {notes.length > 0 && <span className="support">{checkTexts.note(notes)}</span>}
      </div>
      <button type="button" className="mark" aria-label={`${checkTexts.wrong}: ${original}`} aria-pressed={isWrong} onClick={onToggle}>
        {checkTexts.wrong}
      </button>
    </li>
  );
}
