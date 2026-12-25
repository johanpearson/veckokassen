import { useEffect, useState } from "react";
import { answerOf, supabase } from "../account/supabase";
import { whenShown } from "../navigation/when-shown";
import { receptApiTexts } from "../recipes/receptapi.texts";

interface Removed {
  readonly title: string;
}

/** The names of the week's recipes that ReceptAPI has removed, since the rest of them is deleted. */
export function RemovedRecipes({ week }: { week: string }) {
  const [removed, setRemoved] = useState<readonly Removed[]>([]);
  useEffect(
    () =>
      whenShown(async () => {
        const answer = await answerOf(supabase.from("removed_recipes").select("title").eq("week", week).order("title"));
        if (answer) setRemoved(answer);
      }),
    [week],
  );
  return (
    <output className="exclusion-notes">
      {removed.map((recipe) => (
        <span key={recipe.title} className="excluded">
          {receptApiTexts.removed(recipe)}
        </span>
      ))}
    </output>
  );
}
