import { canBeSuggested } from "@veckokassen/domain";
import { goTo } from "../navigation/navigation";
import { LoadedRecipes } from "../recipes/LoadedRecipes";
import { allRecipes } from "../recipes/saved-recipes";
import { ChooseList } from "./ChooseList";
import { useNewWeek } from "./use-new-week";
import { dinners, type Week } from "./use-week";
import { WeekProblem } from "./WeekProblem";
import { WeekRow } from "./WeekRow";
import { weekTexts } from "./week.texts";
import { shoppingUrl, weekUrl } from "./week-url";

interface ChooseScreenProps {
  week: Week;
  thisWeek: string;
  nextWeek: string;
}

export function ChooseScreen({ week, thisWeek, nextWeek }: ChooseScreenProps) {
  useNewWeek(thisWeek);
  return (
    <div className="page">
      <header className="choose-top">
        <div className="choose-title">
          <h1 className="recipe-title">{weekTexts.title(week)}</h1>
          <a href={import.meta.env.BASE_URL}>{weekTexts.home}</a>
        </div>
        <fieldset className="switch" aria-label={weekTexts.whichWeek}>
          {([[thisWeek, weekTexts.thisWeek], [nextWeek, weekTexts.nextWeek]] as const).map(([name, text]) => (
            <button key={name} type="button" aria-pressed={week.name === name} onClick={() => goTo({ path: weekUrl(name), isReplacing: true })}>
              {text}
            </button>
          ))}
        </fieldset>
      </header>
      <main className="choose-main">
        <LoadedRecipes list={allRecipes}>
          {(recipes) => (
            <>
              <WeekRow recipes={recipes} chosen={week.recipeIds ?? []} />
              <ChooseList recipes={recipes.filter(({ ingredients }) => canBeSuggested(ingredients))} week={week} />
            </>
          )}
        </LoadedRecipes>
      </main>
      <footer className="week-bar">
        <output>{week.recipeIds && weekTexts.count(week.recipeIds, dinners)}</output>
        <a href={shoppingUrl(week.name)}>{weekTexts.toShoppingList}</a>
        <WeekProblem problem={week.problem} />
      </footer>
    </div>
  );
}
