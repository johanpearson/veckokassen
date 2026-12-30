import type { FormEvent } from "react";
import "./LinkForm.css";
import { recipesTexts } from "./recipes.texts";
import type { ImportStatus } from "./use-import";

interface LinkFormProps {
  /** What the field starts with. */
  shared: string | undefined;
  status: ImportStatus | undefined;
  /** What to say about the fetching. */
  texts: Readonly<Record<ImportStatus, string>>;
  fetchLink: (link: string) => void;
}

/** Fetches a recipe from a link. */
export function LinkForm({ shared, status, texts, fetchLink }: LinkFormProps) {
  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    fetchLink(String(new FormData(event.currentTarget).get("link")).trim());
  };
  return (
    <form className="link-form" noValidate onSubmit={submit}>
      <label htmlFor="link">{recipesTexts.linkLabel}</label>
      <div>
        <input id="link" name="link" type="url" placeholder="https://" defaultValue={shared} autoComplete="off" aria-describedby="link-status" />
        <button type="submit" disabled={status === "fetching"}>
          {recipesTexts.fetch}
        </button>
      </div>
      <output id="link-status">{status && texts[status]}</output>
    </form>
  );
}
