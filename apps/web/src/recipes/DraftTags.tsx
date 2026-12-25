import type { FormPart } from "./RecipeForm";
import { tagsIn } from "./recipe-draft";
import { TagPicker } from "./TagPicker";

/** Follows the ingredients until somebody chooses. */
export const DraftTags = ({ draft, left, onChange }: FormPart) => (
  <TagPicker tags={tagsIn(draft)} isSuggested={!draft.tags} isMissing={left?.foodType === true} onChange={(tags) => onChange({ ...draft, tags })} />
);
