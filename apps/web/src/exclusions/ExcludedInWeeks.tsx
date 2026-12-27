import type { Exclusions } from "@veckokassen/domain";
import { useEffect, useState } from "react";
import { RetryButton } from "../account/RetryButton";
import { whenShown } from "../navigation/when-shown";
import { ReceptApiLinkFor } from "../recipes/ReceptApiLinkFor";
import { allRecipes, type SavedRecipe } from "../recipes/saved-recipes";
import { loadRecipeIds } from "../week/week-recipes";
import { weekUrl } from "../week/week-url";
import { excludedAmong } from "./excluded";
import { ExcludedRecipes } from "./ExcludedRecipes";
import { exclusionsTexts } from "./exclusions.texts";

interface PlannedWeek {
  readonly name: string;
  readonly recipes: readonly SavedRecipe[];
}

async function loadPlanned(weeks: readonly string[]): Promise<readonly PlannedWeek[] | "unreachable"> {
  const [all, ...idsOfWeeks] = await Promise.all([allRecipes.load(), ...weeks.map(loadRecipeIds)]);
  if (all === "unreachable" || idsOfWeeks.includes("unreachable")) return "unreachable";
  return weeks.map((name, index) => ({ name, recipes: all.filter(({ id }) => idsOfWeeks[index]?.includes(id)) }));
}

/** For Hem and Standardval, when something is left out. The person may never go to the week again. */
export function ExcludedInWeeks({ exclusions, thisWeek, nextWeek }: { exclusions: Exclusions; thisWeek: string; nextWeek: string }) {
  const [planned, setPlanned] = useState<Awaited<ReturnType<typeof loadPlanned>>>([]);
  useEffect(() => whenShown(() => void loadPlanned([thisWeek, nextWeek]).then(setPlanned)), [thisWeek, nextWeek]);

  if (planned === "unreachable") {
    return (
      <>
        <p role="alert">{exclusionsTexts.notChecked}</p>
        <RetryButton className="text-button" />
      </>
    );
  }
  const excludedIn = planned.map((week) => ({ week, excluded: excludedAmong(week.recipes, exclusions) }));
  return (
    <>
      {excludedIn.map(({ week, excluded }) => (
        <ExcludedRecipes
          key={week.name}
          excluded={excluded}
          place={exclusionsTexts.week(week)}
          action={({ recipe }) => (
            <a className="text-button" href={weekUrl(week.name)} aria-label={exclusionsTexts.changeLabel(recipe)}>
              {exclusionsTexts.change}
            </a>
          )}
        />
      ))}
      <ReceptApiLinkFor recipes={excludedIn.flatMap(({ excluded }) => excluded.map(({ recipe }) => recipe))} />
    </>
  );
}
