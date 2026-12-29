import { Heart } from "lucide-react";
import { useState } from "react";
import "./HeartButton.css";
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
        <Heart size={24} fill={isSaved ? "currentColor" : "none"} aria-hidden="true" />
      </button>
      <output>{status && recipeTexts.heart[status]}</output>
    </div>
  );
}
