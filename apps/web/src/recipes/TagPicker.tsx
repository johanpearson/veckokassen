import { foodTypes, hasFoodType, type RecipeTag, styles, toggledTag } from "@veckokassen/domain";
import { useId } from "react";
import { Chip } from "../components/Chip";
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
    <div className="chip-row">
      {group.map((tag) => (
        <Chip key={tag} isChosen={tags.includes(tag)} onPress={() => onChange(toggledTag(tags, tag))}>
          {tagsTexts.names[tag]}
        </Chip>
      ))}
    </div>
  );
  return (
    <>
      <fieldset className={isMissing ? "tags small-chips tags-missing" : "tags small-chips"} aria-describedby={`${id}-hint`}>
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
      <fieldset className="tags small-chips">
        <legend>{tagsTexts.styles}</legend>
        {chips(styles)}
      </fieldset>
    </>
  );
}
