import { type CountedType, countedTypes, type Frequencies, type Frequency, frequencyChoices } from "@veckokassen/domain";
import { Segmented } from "../components/Segmented";
import { Group } from "../design/Group";
import { tagsTexts } from "../recipes/tags.texts";
import { ExactOrLeast } from "./ExactOrLeast";
import "./HowOften.css";
import { planTexts } from "./plan.texts";

interface HowOftenProps {
  frequencies: Frequencies;
  onChange: (change: Partial<Frequencies>) => void;
}

const byText = new Map<string, Frequency>(frequencyChoices.map((choice) => [planTexts.frequency(choice), choice]));

/** The number of dinners with each kind of food. */
export function HowOften({ frequencies, onChange }: HowOftenProps) {
  const { atLeast = [] } = frequencies;
  const withLeast = (type: CountedType, isLeast: boolean) => ({ atLeast: countedTypes.filter((each) => (each === type ? isLeast : atLeast.includes(each))) });
  // A number after 0 or Fritt starts as the least. From one number to another it stays as it is.
  const choose = (type: CountedType, chosen: Frequency = null) => onChange({ [type]: chosen, ...(chosen && !frequencies[type] && withLeast(type, true)) });
  return (
    <Group title={planTexts.howOften} look="form-card">
      {countedTypes.map((type) => {
        const name = tagsTexts.names[type];
        const options = [...byText.keys()].map((text) => ({ value: text, text, name: `${name} ${text}` }));
        return (
          <div key={type} className="how-often">
            {frequencies[type] ? <ExactOrLeast name={name} isLeast={atLeast.includes(type)} onChange={(isLeast) => onChange(withLeast(type, isLeast))} /> : <span aria-hidden="true">{name}</span>}
            <Segmented label={name} options={options} value={planTexts.frequency(frequencies[type])} onChange={(text) => choose(type, byText.get(text))} />
          </div>
        );
      })}
    </Group>
  );
}
