import { countedTypes, type Frequencies, frequencyChoices } from "@veckokassen/domain";
import { tagsTexts } from "../recipes/tags.texts";
import { homeTexts } from "./home.texts";

interface HowOftenProps {
  frequencies: Frequencies;
  onChange: (change: Partial<Frequencies>) => void;
}

/** The number of dinners with each kind of food. */
export function HowOften({ frequencies, onChange }: HowOftenProps) {
  return (
    <div className="how-often">
      <h2>{homeTexts.howOften}</h2>
      {countedTypes.map((type) => (
        <fieldset key={type} aria-label={tagsTexts.names[type]}>
          <span>{tagsTexts.names[type]}</span>
          <div className="switch">
            {frequencyChoices.map((choice) => (
              <button key={choice} type="button" aria-pressed={frequencies[type] === choice} aria-label={`${tagsTexts.names[type]} ${homeTexts.frequency(choice)}`} onClick={() => onChange({ [type]: choice })}>
                {homeTexts.frequency(choice)}
              </button>
            ))}
          </div>
        </fieldset>
      ))}
    </div>
  );
}
