import { importedTexts } from "./imported.texts";
import type { Left, RecipeDraft } from "./recipe-draft";

interface RecipeFieldsProps {
  draft: RecipeDraft;
  left: Left | undefined;
  onChange: (next: RecipeDraft) => void;
}

export function RecipeFields({ draft, left, onChange }: RecipeFieldsProps) {
  return (
    <>
      <label htmlFor="title">{importedTexts.recipeTitle}</label>
      <input id="title" value={draft.title} aria-invalid={left?.title} onChange={({ target }) => onChange({ ...draft, title: target.value })} />
      <div className="field-pair">
        {(["minutes", "servings"] as const).map((field) => (
          <div key={field}>
            <label htmlFor={field}>{importedTexts[field]}</label>
            <input
              id={field}
              inputMode="numeric"
              value={draft[field]}
              aria-invalid={left?.[field]}
              onChange={({ target }) => onChange({ ...draft, [field]: target.value })}
            />
          </div>
        ))}
      </div>
    </>
  );
}
