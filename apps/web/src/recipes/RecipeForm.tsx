import { type FormEvent, type ReactNode, useEffect, useState } from "react";
import { flushSync } from "react-dom";
import { Page } from "../design/Page";
import { importedTexts } from "./imported.texts";
import { withNewRow } from "./own-row";
import { type Left, type RecipeDraft, whatIsLeft } from "./recipe-draft";
import { RecipeFields } from "./RecipeFields";

/** What the part between the title and the save button gets. */
export interface FormPart {
  readonly draft: RecipeDraft;
  readonly left: Left | undefined;
  readonly onChange: (next: RecipeDraft) => void;
}

interface RecipeFormProps {
  title: string;
  back: string;
  start: RecipeDraft;
  /** false when the recipe was not saved. */
  save: (draft: RecipeDraft) => Promise<boolean>;
  onSaved: () => void;
  onBack: () => void;
  children: (part: FormPart) => ReactNode;
}

export function RecipeForm({ title, back, start, save, onSaved, onBack, children }: RecipeFormProps) {
  const [draft, setDraft] = useState(start);
  const [status, setStatus] = useState<"saving" | "notSaved">();
  // The new screen opens where the old one was scrolled to.
  useEffect(() => void window.scrollTo(0, 0), []);
  // Nobody should have to press "Lägg till" for the last ingredient.
  const complete = withNewRow(draft);
  const left = whatIsLeft(complete);

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = event.currentTarget;
    flushSync(() => setDraft(complete));
    if (left) return form.querySelector<HTMLElement>("[aria-invalid=true]")?.focus();
    setStatus("saving");
    if (await save(complete)) onSaved();
    else setStatus("notSaved");
  };

  return (
    <Page title={title}>
      <form className="form" noValidate inert={status === "saving"} onSubmit={submit}>
        <RecipeFields draft={draft} left={left} onChange={setDraft} />
        {children({ draft, left, onChange: setDraft })}
        <output className="left">{left ? importedTexts.left(left) : status && importedTexts[status]}</output>
        <button type="submit" className="main-button">
          {importedTexts.save}
        </button>
        <button type="button" className="text-button" onClick={onBack}>
          {back}
        </button>
      </form>
    </Page>
  );
}
