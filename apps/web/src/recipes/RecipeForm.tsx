import { type FormEvent, type ReactNode, useState } from "react";
import { flushSync } from "react-dom";
import { Page } from "../design/Page";
import { LeaveGuard } from "../navigation/LeaveGuard";
import { Tabs } from "../navigation/Tabs";
import { DraftTags } from "./DraftTags";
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
  /** The screen above. */
  backTo: string;
  children: (part: FormPart) => ReactNode;
}

export function RecipeForm({ title, back, start, save, onSaved, backTo, children }: RecipeFormProps) {
  const [first] = useState(start);
  const [draft, setDraft] = useState(first);
  const [status, setStatus] = useState<"saving" | "notSaved">();
  // Nobody should have to press "Lägg till" for the last ingredient.
  const complete = withNewRow(draft);
  const left = whatIsLeft(complete);

  const isSaving = status === "saving";

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = event.currentTarget;
    flushSync(() => setDraft(complete));
    if (left) return form.querySelector<HTMLElement>("[aria-invalid=true], .tags-missing button")?.focus();
    setStatus("saving");
    if (await save(complete)) onSaved();
    else setStatus("notSaved");
  };

  return (
    <Page title={title} tabs={<Tabs shown="recipes" />}>
      <form className="form" noValidate inert={isSaving} onSubmit={submit}>
        <RecipeFields draft={draft} left={left} onChange={setDraft} />
        {children({ draft, left, onChange: setDraft })}
        <DraftTags draft={draft} left={left} onChange={setDraft} />
        <output className="left">{left ? importedTexts.left(left) : status && importedTexts[status]}</output>
        <button type="submit" className="main-button">
          {importedTexts.save}
        </button>
        <a className="text-button" href={backTo}>
          {back}
        </a>
      </form>
      {(isSaving || draft !== first) && <LeaveGuard isBusy={isSaving} />}
    </Page>
  );
}
