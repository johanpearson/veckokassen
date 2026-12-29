import { foodTypes, hasFoodType, type RecipeTag, styles, toggledTag } from "@veckokassen/domain";
import { useId } from "react";
import { tagsTexts } from "./tags.texts";
import { Unsure } from "./Unsure";

interface TagPickerProps {
  tags: readonly RecipeTag[];
  /** Nobody has chosen, so the tags come from the ingredients. */
  isSuggested: boolean;
  /** Asks for a kind of food. */
  isMissing: boolean;
  onChange: (next: readonly RecipeTag[]) => void;
}

export function TagPicker({ tags, isSuggested, isMissing, onChange }: TagPickerProps) {
  const id = useId();
  const hint = isSuggested && hasFoodType(tags) ? tagsTexts.suggested : undefined;
  const chips = (group: readonly RecipeTag[]) => (
    <div className="chips">
      {group.map((tag) => (
        <button key={tag} type="button" aria-pressed={tags.includes(tag)} onClick={() => onChange(toggledTag(tags, tag))}>
          {tagsTexts.names[tag]}
        </button>
      ))}
    </div>
  );
  return (
    <>
      <fieldset className={isMissing ? "tags tags-missing" : "tags"} aria-describedby={`${id}-hint`}>
        <legend>{tagsTexts.foodTypes}</legend>
        {isMissing ? (
          <Unsure id={`${id}-hint`}>{tagsTexts.missing}</Unsure>
        ) : (
          <p id={`${id}-hint`} className="support">
            {hint}
          </p>
        )}
        {chips(foodTypes)}
      </fieldset>
      <fieldset className="tags">
        <legend>{tagsTexts.styles}</legend>
        {chips(styles)}
      </fieldset>
    </>
  );
}
