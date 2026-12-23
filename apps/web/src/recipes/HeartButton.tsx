import { useState } from "react";
import type { Recipe } from "./load-recipe";
import { recipeTexts } from "./recipe.texts";
import { setSaved } from "./set-saved";

export function HeartButton({ recipe }: { recipe: Recipe }) {
  const [isSaved, setIsSaved] = useState(recipe.isSaved);
  const [status, setStatus] = useState<"saving" | "saved" | "removed" | "failed">();

  const toggle = async () => {
    // Not disabled, because the button would lose its focus.
    if (status === "saving") return;
    setStatus("saving");
    if (!(await setSaved({ recipeId: recipe.id, isSaved: !isSaved }))) return setStatus("failed");
    setIsSaved(!isSaved);
    setStatus(isSaved ? "removed" : "saved");
  };

  return (
    <div className="heart">
      <button type="button" className="round-button" aria-label={isSaved ? recipeTexts.heart.remove : recipeTexts.heart.save} onClick={toggle}>
        <svg viewBox="0 0 24 24" width="24" aria-hidden="true" className={isSaved ? "heart-filled" : undefined}>
          <path d="M12 20S4 15 4 9.2A4.2 4.2 0 0 1 12 7.4A4.2 4.2 0 0 1 20 9.2C20 15 12 20 12 20z" />
        </svg>
      </button>
      <output>{status && recipeTexts.heart[status]}</output>
    </div>
  );
}
