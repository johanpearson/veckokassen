import { nutritionTraits, type NutritionTrait } from "@veckokassen/domain";
import { nutritionTexts } from "./nutrition.texts";

interface TraitFilterProps {
  traits: readonly NutritionTrait[];
  /** How many recipes that cannot be shown while a trait is chosen. */
  missing: number;
  onChange: (traits: readonly NutritionTrait[]) => void;
}

export function TraitFilter({ traits, missing, onChange }: TraitFilterProps) {
  const toggled = (trait: NutritionTrait) => nutritionTraits.filter((each) => (each === trait) !== traits.includes(each));
  return (
    <div className="trait-filter">
      <fieldset className="chips" aria-label={nutritionTexts.filter}>
        {nutritionTraits.map((trait) => (
          <button key={trait} type="button" aria-pressed={traits.includes(trait)} onClick={() => onChange(toggled(trait))}>
            {nutritionTexts.traits[trait].name}
          </button>
        ))}
      </fieldset>
      {traits.length > 0 && <p className="support">{nutritionTexts.limits(traits)}</p>}
      {traits.length > 0 && missing > 0 && <p className="support">{nutritionTexts.missing(missing)}</p>}
    </div>
  );
}
