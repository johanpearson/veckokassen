import type { IngredientDraft } from "./ingredient-draft";
import { IngredientRow } from "./IngredientRow";

interface IngredientRowsProps {
  rows: readonly IngredientDraft[];
  onChange: (next: IngredientDraft[]) => void;
  /** Without it, a row can only be skipped. */
  onRemove?: (row: IngredientDraft) => void;
}

export function IngredientRows({ rows, onChange, onRemove }: IngredientRowsProps) {
  return (
    <ul className="rows">
      {rows.map((row, index) => (
        // The same row can be written twice, and the fields keep nothing of their own.
        <IngredientRow
          key={index}
          row={row}
          onChange={(next) => onChange(rows.map((other) => (other === row ? next : other)))}
          onRemove={onRemove && (() => onRemove(row))}
        />
      ))}
    </ul>
  );
}
