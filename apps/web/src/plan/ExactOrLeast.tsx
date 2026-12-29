import { ChevronsUpDown } from "lucide-react";
import { planTexts } from "./plan.texts";

interface ExactOrLeastProps {
  /** The kind of food. */
  name: string;
  isLeast: boolean;
  onChange: (isLeast: boolean) => void;
}

/** The kind of food, and whether the chosen number is exact. A press changes that. */
export function ExactOrLeast({ name, isLeast, onChange }: ExactOrLeastProps) {
  const texts = isLeast ? planTexts.atLeast : planTexts.exact;
  return (
    <button type="button" className="exact-or-least" aria-label={`${name} ${texts.name}. ${texts.change}`} onClick={() => onChange(!isLeast)}>
      {name}{" "}
      <span>
        {texts.name}
        <ChevronsUpDown size={12} aria-hidden="true" />
      </span>
    </button>
  );
}
