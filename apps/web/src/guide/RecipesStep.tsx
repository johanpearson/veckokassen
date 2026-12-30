import { X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { RetryButton } from "../account/RetryButton";
import { Surface } from "../components/Surface";
import { Toast } from "../components/Toast";
import type { LatestChange } from "../design/latest-change";
import { goTo } from "../navigation/navigation";
import { Plate } from "../plates/Plate";
import { LinkForm } from "../recipes/LinkForm";
import { plateOf } from "../recipes/plate-of";
import { recipesUrl } from "../recipes/recipes-url";
import { recipesTexts } from "../recipes/recipes.texts";
import { type SavedRecipe, savedRecipes } from "../recipes/saved-recipes";
import { setSaved } from "../recipes/set-saved";
import { useImport } from "../recipes/use-import";
import { guideTexts } from "./guide.texts";
import { StepFrame, type StepProps } from "./StepFrame";

const texts = guideTexts.recipes;

/** Each recipe is reviewed on a screen of its own, and then the person comes back here. */
export function RecipesStep(props: StepProps) {
  const { shared, status, fetchLink } = useImport();
  const [recipes, setRecipes] = useState<readonly SavedRecipe[]>([]);
  const [isUnreachable, setIsUnreachable] = useState(false);
  const [latest, setLatest] = useState<LatestChange>();
  const toast = useRef<HTMLDivElement>(null);
  const show = (loaded: Awaited<ReturnType<typeof savedRecipes.load>>) => {
    setIsUnreachable(loaded === "unreachable");
    if (loaded !== "unreachable") setRecipes(loaded);
  };
  useEffect(() => void savedRecipes.load().then(show), []);
  const review = (link: string) => {
    // The review leads back there. Without that step, the next link would open the review of this one again.
    goTo({ path: recipesUrl });
    fetchLink(link);
  };
  const change = async (recipe: SavedRecipe, isSaved: boolean) => {
    // The pressed button disappears.
    toast.current?.focus({ preventScroll: true });
    const isChanged = await setSaved({ recipeId: recipe.id, isSaved });
    if (!isChanged) return setLatest({ text: guideTexts.notSaved });
    setLatest(isSaved ? undefined : { text: texts.removed(recipe), undo: () => void change(recipe, true) });
    show(await savedRecipes.load());
  };

  return (
    <StepFrame {...props} title={texts.title} intro={texts.intro} next={guideTexts.next} skip={guideTexts.skip} bottom={<Toast ref={toast} latest={latest} onClose={() => setLatest(undefined)} />}>
      <Surface look="milk" className="form-card">
        <LinkForm shared={shared} status={status} texts={texts.status} fetchLink={review} />
      </Surface>
      {recipes.length > 0 && (
        <>
          <Surface look="milk" className="rows-card">
            <ul className="rows guide-recipes" aria-label={texts.list}>
              {recipes.map((recipe) => (
                <li key={recipe.id}>
                  <Plate {...plateOf(recipe)} />
                  <span>
                    <strong>{recipe.title}</strong>
                    <span className="support">{recipesTexts.facts(recipe)}</span>
                  </span>
                  <button type="button" className="icon-button" aria-label={texts.remove(recipe)} onClick={() => change(recipe, false)}>
                    <X size={22} aria-hidden="true" />
                  </button>
                </li>
              ))}
            </ul>
          </Surface>
          <p className="support">{texts.saved(recipes.length)}</p>
        </>
      )}
      {isUnreachable && (
        <>
          <p role="alert">{recipesTexts.unreachable}</p>
          <RetryButton className="text-button" />
        </>
      )}
    </StepFrame>
  );
}
