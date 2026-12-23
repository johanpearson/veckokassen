import { type FormEvent, useState } from "react";
import { ImportedScreen } from "./ImportedScreen";
import { type ImportedRecipe, type ImportError, importRecipe } from "./import-recipe";
import { recipesTexts } from "./recipes.texts";
import { SavedRecipes } from "./SavedRecipes";
import { recipesUrl } from "./recipes-url";

const statusTexts = { ...recipesTexts.errors, fetching: recipesTexts.fetching, saved: recipesTexts.saved };

export function RecipesScreen() {
  const [imported, setImported] = useState<ImportedRecipe>();
  const [status, setStatus] = useState<ImportError | "fetching" | "saved">();

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const link = String(new FormData(event.currentTarget).get("link")).trim();
    setStatus("fetching");
    const result = await importRecipe(link);
    if (typeof result === "string") return setStatus(result);
    setStatus(undefined);
    setImported(result);
  };
  const leave = (next?: "saved") => {
    setImported(undefined);
    setStatus(next);
  };

  if (imported) return <ImportedScreen recipe={imported} onSaved={() => leave("saved")} onBack={() => leave()} />;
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
            <input id="link" name="link" type="url" placeholder="https://" autoComplete="off" aria-describedby="link-status" />
            <button type="submit" disabled={status === "fetching"}>
              {recipesTexts.fetch}
            </button>
          </div>
          <output id="link-status">{status && statusTexts[status]}</output>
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
