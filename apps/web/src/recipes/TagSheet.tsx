import type { RecipeTag } from "@veckokassen/domain";
import { useEffect, useRef, useState } from "react";
import { Sheet } from "../components/Sheet";
import type { Recipe } from "./load-recipe";
import { TagForm, type TagStatus } from "./TagForm";
import { tagsTexts } from "./tags.texts";

interface TagSheetProps {
  recipe: Recipe;
  onSaved: (tags: readonly RecipeTag[]) => void;
  onClose: () => void;
}

/** The kinds of food and the styles. Nothing is changed until it is saved. */
export function TagSheet({ recipe, onSaved, onClose }: TagSheetProps) {
  const sheet = useRef<HTMLDialogElement>(null);
  const [status, setStatus] = useState<TagStatus>();
  useEffect(() => sheet.current?.showModal(), []);
  const close = () => sheet.current?.close();
  const save = (tags: readonly RecipeTag[]) => {
    onSaved(tags);
    close();
  };
  return (
    <Sheet ref={sheet} title={tagsTexts.title} isBusy={status === "saving"} onClose={onClose}>
      <TagForm recipe={recipe} status={status} onStatus={setStatus} onSaved={save} onCancel={close} />
    </Sheet>
  );
}
