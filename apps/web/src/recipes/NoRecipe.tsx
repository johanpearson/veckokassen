import { RetryButton } from "../account/RetryButton";
import { Tabs } from "../navigation/Tabs";
import { recipeTexts } from "./recipe.texts";

/** Instead of a recipe that is not here yet, or not at all. */
export const NoRecipe = ({ why, backTo }: { why: "loading" | "missing" | "unreachable"; backTo: string }) => (
  <div className="page">
    <main className="content">
      <h1 className="recipe-title">{recipeTexts[why]}</h1>
      {why === "unreachable" && <RetryButton className="text-button" />}
      <a className="source" href={backTo}>
        {recipeTexts.back(backTo)}
      </a>
    </main>
    <Tabs shown="recipes" />
  </div>
);
