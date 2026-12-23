import { type FormEvent, useState } from "react";
import { ImportedScreen } from "./ImportedScreen";
import { type ImportedRecipe, type ImportError, importRecipe } from "./import-recipe";
import { recipesTexts } from "./recipes.texts";

export function RecipesScreen() {
  const [result, setResult] = useState<ImportedRecipe | ImportError>();
  const [busy, setBusy] = useState(false);

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const link = String(new FormData(event.currentTarget).get("link")).trim();
    setBusy(true);
    setResult(undefined);
    setResult(await importRecipe(link));
    setBusy(false);
  };

  if (typeof result === "object") return <ImportedScreen recipe={result} onBack={() => setResult(undefined)} />;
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
            <button type="submit" disabled={busy}>
              {recipesTexts.fetch}
            </button>
          </div>
          <output id="link-status">{busy ? recipesTexts.fetching : result && recipesTexts.errors[result]}</output>
        </form>
      </header>
      <main className="content">
        <p>{recipesTexts.notBuiltYet}</p>
      </main>
    </div>
  );
}
