import { type StyleWishes as Wishes, wishedStyles } from "@veckokassen/domain";
import { homeTexts } from "./home.texts";

interface StyleWishesProps {
  wishes: Wishes;
  onChange: (change: Partial<Wishes>) => void;
}

/** Recipes of these kinds are suggested first. */
export function StyleWishes({ wishes, onChange }: StyleWishesProps) {
  return (
    <fieldset className="tags style-wishes">
      <legend>{homeTexts.gladly}</legend>
      <div className="chips">
        {wishedStyles.map((style) => (
          <button key={style} type="button" aria-pressed={wishes[style]} onClick={() => onChange({ [style]: !wishes[style] })}>
            {homeTexts.styles[style]}
          </button>
        ))}
      </div>
    </fieldset>
  );
}
