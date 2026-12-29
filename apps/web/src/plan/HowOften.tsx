import { countedTypes, type Frequencies, type Frequency, frequencyChoices } from "@veckokassen/domain";
import { Segmented } from "../components/Segmented";
import { Group } from "../design/Group";
import { tagsTexts } from "../recipes/tags.texts";
import "./HowOften.css";
import { planTexts } from "./plan.texts";

interface HowOftenProps {
  frequencies: Frequencies;
  onChange: (change: Partial<Frequencies>) => void;
}

const byText = new Map<string, Frequency>(frequencyChoices.map((choice) => [planTexts.frequency(choice), choice]));

/** The number of dinners with each kind of food. */
export function HowOften({ frequencies, onChange }: HowOftenProps) {
  return (
    <Group title={planTexts.howOften} look="form-card">
      {countedTypes.map((type) => {
        const name = tagsTexts.names[type];
        const options = [...byText.keys()].map((text) => ({ value: text, text, name: `${name} ${text}` }));
        return (
          <div key={type} className="how-often">
            <span aria-hidden="true">{name}</span>
            <Segmented label={name} options={options} value={planTexts.frequency(frequencies[type])} onChange={(text) => onChange({ [type]: byText.get(text) })} />
          </div>
        );
      })}
    </Group>
  );
}
