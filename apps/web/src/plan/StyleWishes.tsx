import { type StyleWishes as Wishes, wishedStyles } from "@veckokassen/domain";
import { planTexts } from "./plan.texts";
import { WishedNutrition } from "./WishedNutrition";

interface StyleWishesProps {
  wishes: Wishes;
  onChange: (change: Partial<Wishes>) => void;
}

/** Recipes of these kinds are suggested first. */
export function StyleWishes({ wishes, onChange }: StyleWishesProps) {
  return (
    <fieldset className="tags style-wishes">
      <legend>{planTexts.gladly}</legend>
      <div className="chips">
        {wishedStyles.map((style) => (
          <button key={style} type="button" aria-pressed={wishes[style]} onClick={() => onChange({ [style]: !wishes[style] })}>
            {planTexts.styles[style]}
          </button>
        ))}
      </div>
      <WishedNutrition wishes={wishes} />
    </fieldset>
  );
}
