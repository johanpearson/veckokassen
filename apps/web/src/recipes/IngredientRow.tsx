import { useRef } from "react";
import { flushSync } from "react-dom";
import { ClosedRow } from "./ClosedRow";
import { importedTexts } from "./imported.texts";
import { type IngredientDraft, whatIsMissing } from "./ingredient-draft";
import { IngredientFields } from "./IngredientFields";

interface IngredientRowProps {
  row: IngredientDraft;
  onChange: (next: IngredientDraft) => void;
}

export function IngredientRow({ row, onChange }: IngredientRowProps) {
  const element = useRef<HTMLLIElement>(null);
  /** The pressed button disappears, so the focus moves to what replaced it. */
  const replace = (changes: Partial<IngredientDraft>) => {
    flushSync(() => onChange({ ...row, ...changes }));
    element.current?.querySelector<HTMLElement>("input, button")?.focus();
  };
  const isSolved = !row.isOpen && !whatIsMissing(row);

  if (row.isSkipped || isSolved) {
    return (
      <li ref={element} className="closed-row">
        <ClosedRow row={row} onOpen={() => replace({ isSkipped: false, isOpen: true })} />
      </li>
    );
  }
  return (
    <li ref={element}>
      <IngredientFields row={row} onChange={onChange} />
      <button type="button" className="text-button" aria-label={`${importedTexts.skip}: ${row.original}`} onClick={() => replace({ isSkipped: true })}>
        {importedTexts.skip}
      </button>
    </li>
  );
}
