import type { ChildAge } from "@veckokassen/domain";
import { homeTexts } from "./home.texts";

const ages: readonly ChildAge[] = ["child_1_3", "child_4_9", "child_10_17"];

interface ChildAgesProps {
  ages: readonly ChildAge[];
  onChange: (ages: readonly ChildAge[]) => void;
}

export function ChildAges({ ages: chosen, onChange }: ChildAgesProps) {
  return chosen.map((age, index) => (
    <div key={index} className="choice-row">
      <label htmlFor={`child-${index}`}>{homeTexts.childAge(index, chosen)}</label>
      <select id={`child-${index}`} value={age} onChange={({ target }) => onChange(chosen.with(index, ages[target.selectedIndex] ?? age))}>
        {ages.map((each) => (
          <option key={each} value={each}>
            {homeTexts.ages[each]}
          </option>
        ))}
      </select>
    </div>
  ));
}
