import { useRef } from "react";
import { flushSync } from "react-dom";
import { ClosedRow } from "./ClosedRow";
import { importedTexts } from "./imported.texts";
import type { IngredientDraft } from "./ingredient-draft";
import { IngredientFields } from "./IngredientFields";
import "./IngredientRow.css";

interface IngredientRowProps {
  row: IngredientDraft;
  onChange: (next: IngredientDraft) => void;
  /** Without it, the row can only be skipped. */
  onRemove?: (() => void) | undefined;
}

export function IngredientRow({ row, onChange, onRemove }: IngredientRowProps) {
  const element = useRef<HTMLLIElement>(null);
  /** The pressed button disappears, so the focus moves to what replaced it. */
  const replace = (changes: Partial<IngredientDraft>) => {
    flushSync(() => onChange({ ...row, ...changes }));
    element.current?.querySelector<HTMLElement>("input, button")?.focus();
  };

  if (row.isSkipped || !row.isOpen) {
    return (
      <li ref={element} className="closed-row">
        <ClosedRow row={row} onOpen={() => replace({ isSkipped: false, isOpen: true })} />
      </li>
    );
  }
  const leaveOut = onRemove ? importedTexts.remove : importedTexts.skip;
  return (
    <li ref={element}>
      <IngredientFields row={row} onChange={onChange} />
      <button type="button" className="text-button" aria-label={`${leaveOut}: ${row.original}`} onClick={onRemove ?? (() => replace({ isSkipped: true }))}>
        {leaveOut}
      </button>
    </li>
  );
}
