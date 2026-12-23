import { type FormEvent, useEffect, useRef, useState } from "react";
import { goTo } from "../navigation/navigation";
import { type ImportError, importRecipe } from "./import-recipe";
import { recipesTexts } from "./recipes.texts";
import { SavedRecipes } from "./SavedRecipes";
import { recipesUrl } from "./recipes-url";

const statusTexts = { ...recipesTexts.errors, fetching: recipesTexts.fetching, saved: recipesTexts.saved };

interface RecipesScreenProps {
  /** A recipe from a link was saved just now. */
  isJustSaved: boolean;
  onShown: () => void;
}

export function RecipesScreen({ isJustSaved, onShown }: RecipesScreenProps) {
  const [status, setStatus] = useState<ImportError | "fetching" | "saved" | undefined>(isJustSaved ? "saved" : undefined);
  useEffect(onShown, [onShown]);
  const isLeft = useRef(false);
  useEffect(() => {
    isLeft.current = false;
    return () => void (isLeft.current = true);
  }, []);

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const link = String(new FormData(event.currentTarget).get("link")).trim();
    setStatus("fetching");
    const result = await importRecipe(link);
    if (typeof result === "string") return setStatus(result);
    // The person can have opened something else while the page was fetched.
    if (!isLeft.current) goTo({ path: `${recipesUrl}/granska`, memory: { imported: result } });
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
