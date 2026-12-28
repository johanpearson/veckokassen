import { RetryButton } from "../account/RetryButton";
import { goTo, pathAbove } from "../navigation/navigation";
import { Tabs } from "../navigation/Tabs";
import type { Week } from "../week/use-week";
import { WeekButton } from "../week/WeekButton";
import { isOwn } from "./is-own";
import { OwnRecipeActions } from "./OwnRecipeActions";
import { OwnRecipeScreen } from "./OwnRecipeScreen";
import { ReceptApiLinkFor } from "./ReceptApiLinkFor";
import { RecipeField } from "./RecipeField";
import { RecipeIngredients } from "./RecipeIngredients";
import { RecipeNutrition } from "./RecipeNutrition";
import { RecipeNotes } from "./RecipeNotes";
import { RecipeTags } from "./RecipeTags";
import { recipeTexts } from "./recipe.texts";
import { useRecipe } from "./use-recipe";

interface RecipeScreenProps {
  id: string;
  isEditing: boolean;
  recipeUrl: string;
  week: Week;
}

export function RecipeScreen({ id, isEditing, recipeUrl, week }: RecipeScreenProps) {
  const { recipe, setRecipe, load } = useRecipe(id, week);
  const showSaved = () => {
    setRecipe("loading");
    load();
    goTo({ path: recipeUrl });
  };

  const backTo = pathAbove();
  if (typeof recipe === "string") {
    return (
      <div className="page">
        <main className="content">
          <h1 className="recipe-title">{recipeTexts[recipe]}</h1>
          {recipe === "unreachable" && <RetryButton className="text-button" />}
          <a className="source" href={backTo}>
            {recipeTexts.back(backTo)}
          </a>
        </main>
        <Tabs shown="recipes" />
      </div>
    );
  }
  if (isEditing && isOwn(recipe)) return <OwnRecipeScreen recipe={recipe} backTo={recipeUrl} onSaved={showSaved} />;
  return (
    <div className="page">
      <RecipeField recipe={recipe} backTo={backTo} />
      <main className="content recipe">
        <div>
          <h1 className="recipe-title">{recipe.title}</h1>
          <p className="support">{recipeTexts.facts(recipe)}</p>
          <RecipeTags recipe={recipe} onSaved={(tags) => setRecipe({ ...recipe, tags })} />
        </div>
        <RecipeIngredients recipe={recipe} week={week} />
        <p className="support">{recipeTexts.allergy(recipe)}</p>
        <RecipeNutrition recipe={recipe} />
        {recipe.steps && (
          <section>
            <h2>{recipeTexts.steps}</h2>
            <p className="steps">{recipe.steps}</p>
          </section>
        )}
        <RecipeNotes recipe={recipe} onSaved={(notes) => setRecipe({ ...recipe, notes })} />
        <WeekButton week={week} recipe={recipe} />
        {recipe.url && (
          <a className="text-button" href={recipe.url} target="_blank" rel="noreferrer">
            {recipeTexts.stepsAt(recipe.url)}
          </a>
        )}
        <ReceptApiLinkFor recipes={[recipe]} />
        {isOwn(recipe) && <OwnRecipeActions changeUrl={`${recipeUrl}/andra`} id={id} backTo={backTo} />}
      </main>
      <Tabs shown="recipes" />
    </div>
  );
}
