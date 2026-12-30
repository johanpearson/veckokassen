import { X } from "lucide-react";
import { useEffect, useState } from "react";
import { Surface } from "../components/Surface";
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
  const [isNotSaved, setIsNotSaved] = useState(false);
  useEffect(() => void savedRecipes.load().then((loaded) => loaded !== "unreachable" && setRecipes(loaded)), []);
  const review = (link: string) => {
    // The review leads back there. Without that step, the next link would open the review of this one again.
    goTo({ path: recipesUrl });
    fetchLink(link);
  };
  const remove = async ({ id }: SavedRecipe) => {
    const isRemoved = await setSaved({ recipeId: id, isSaved: false });
    setIsNotSaved(!isRemoved);
    if (isRemoved) setRecipes((all) => all.filter((recipe) => recipe.id !== id));
  };

  return (
    <StepFrame {...props} title={texts.title} intro={texts.intro} next={guideTexts.next} skip={guideTexts.skip}>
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
                  <button type="button" className="icon-button" aria-label={texts.remove(recipe.title)} onClick={() => remove(recipe)}>
                    <X size={22} aria-hidden="true" />
                  </button>
                </li>
              ))}
            </ul>
          </Surface>
          <p className="support">{texts.saved(recipes.length)}</p>
        </>
      )}
      {isNotSaved && <p role="alert">{guideTexts.notSaved}</p>}
    </StepFrame>
  );
}
