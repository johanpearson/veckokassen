import { recipesTexts } from "./recipes.texts";

interface NoMatchProps {
  hasQuery: boolean;
  /** There would be recipes here without the traits. */
  isFromTraits: boolean;
  onClearTraits: () => void;
}

export function NoMatch({ hasQuery, isFromTraits, onClearTraits }: NoMatchProps) {
  if (!isFromTraits) return <p>{recipesTexts.noMatch}</p>;
  return (
    <div className="no-match">
      <p>{hasQuery ? recipesTexts.noSearchAndTraitMatch : recipesTexts.noTraitMatch}</p>
      <button type="button" className="text-button" onClick={onClearTraits}>
        {recipesTexts.clearTraits}
      </button>
    </div>
  );
}
