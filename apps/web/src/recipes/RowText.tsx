import { importedTexts } from "./imported.texts";
import type { IngredientDraft } from "./ingredient-draft";

export function RowText({ row }: { row: IngredientDraft }) {
  if (!row.isSkipped) return <span>{importedTexts.understood(row)}</span>;
  return row.isHeading ? <h3>{row.original}</h3> : <s>{row.original}</s>;
}
