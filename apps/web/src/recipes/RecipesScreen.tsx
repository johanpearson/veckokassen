import { type FormEvent, useEffect, useState } from "react";
import { recipesTexts } from "./recipes.texts";
import { SavedRecipes } from "./SavedRecipes";
import { recipesUrl } from "./recipes-url";
import { useImport } from "./use-import";

const statusTexts = { ...recipesTexts.errors, noLink: recipesTexts.noLink, fetching: recipesTexts.fetching };

interface RecipesScreenProps {
  /** A recipe from a link was saved just now. */
  isJustSaved: boolean;
  onShown: () => void;
}

export function RecipesScreen({ isJustSaved, onShown }: RecipesScreenProps) {
  const { shared, status, fetchLink } = useImport();
  const [justSaved] = useState(isJustSaved && recipesTexts.saved);
  useEffect(onShown, [onShown]);

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    fetchLink(String(new FormData(event.currentTarget).get("link")).trim());
  };

  return (
    <div className="page">
      <header className="top-field top-field-blue">
        <div className="top-bar">
          <h1>{recipesTexts.title}</h1>
          <a href={import.meta.env.BASE_URL}>{recipesTexts.week}</a>
        </div>
        <form className="link-form" noValidate onSubmit={submit}>
          <label htmlFor="link">{recipesTexts.linkLabel}</label>
          <div>
            <input id="link" name="link" type="url" placeholder="https://" defaultValue={shared} autoComplete="off" aria-describedby="link-status" />
            <button type="submit" disabled={status === "fetching"}>
              {recipesTexts.fetch}
            </button>
          </div>
          <output id="link-status">{status ? statusTexts[status] : justSaved}</output>
        </form>
      </header>
      <main className="saved-recipes">
        <SavedRecipes />
      </main>
      <footer className="bottom-bar">
        <a className="main-button" href={`${recipesUrl}/nytt`}>
          {recipesTexts.writeOwn}
        </a>
      </footer>
    </div>
  );
}
