import { type Frequencies, typeCounts } from "@veckokassen/domain";
import type { SavedRecipe } from "../recipes/saved-recipes";
import { tagsOf } from "../recipes/tags-of";
import { weekTexts } from "./week.texts";

/** How the chosen recipes follow the choices. What differs stands out. */
export function TypeCounts({ recipes, frequencies }: { recipes: readonly SavedRecipe[]; frequencies: Frequencies }) {
  const counts = typeCounts(recipes.map((recipe) => ({ tags: tagsOf(recipe) })), frequencies);
  return (
    <output className="type-counts">
      {counts.map((each) => {
        const Text = each.count === each.wanted ? "span" : "strong";
        return <Text key={each.type}>{weekTexts.typeCount(each)}</Text>;
      })}
    </output>
  );
}
