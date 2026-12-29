import { allergies as allAllergies, type Allergy } from "@veckokassen/domain";
import { useId } from "react";
import { Chip } from "../components/Chip";
import type { ExclusionChange } from "./exclusions";
import { exclusionsTexts } from "./exclusions.texts";

interface AllergyPickerProps {
  allergies: readonly Allergy[];
  onChange: (change: ExclusionChange) => void;
}

export function AllergyPicker({ allergies, onChange }: AllergyPickerProps) {
  const id = useId();
  return (
    <fieldset className="tags small-chips" aria-describedby={`${id}-hint`}>
      <legend>{exclusionsTexts.allergies}</legend>
      <p id={`${id}-hint`} className="support">
        {exclusionsTexts.allergiesHint}
      </p>
      <div className="chip-row">
        {allAllergies.map((name) => {
          const isExcluded = allergies.includes(name);
          return (
            <Chip key={name} isChosen={isExcluded} onPress={() => onChange({ ware: { kind: "allergy", name }, isExcluded: !isExcluded })}>
              {exclusionsTexts.name(name)}
            </Chip>
          );
        })}
      </div>
      {allergies.length > 0 && <p>{exclusionsTexts.read}</p>}
    </fieldset>
  );
}
