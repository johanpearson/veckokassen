import { type LucideIcon, Minus, Plus } from "lucide-react";
import { stepperTexts } from "./stepper.texts";

interface StepperProps {
  label: string;
  value: number;
  min: number;
  max: number;
  onChange: (value: number) => void;
}

/** A number with minus and plus. */
export function Stepper({ label, value, min, max, onChange }: StepperProps) {
  const button = (next: number, name: string, Icon: LucideIcon) => {
    const isOutside = next < min || next > max;
    return (
      // Not disabled, because the button would lose its focus.
      <button type="button" aria-label={name} aria-disabled={isOutside} onClick={() => isOutside || onChange(next)}>
        <Icon size={20} strokeWidth={3} aria-hidden="true" />
      </button>
    );
  };
  return (
    <fieldset className="choice-row" aria-label={label}>
      <span>{label}</span>
      {button(value - 1, stepperTexts.fewer(label), Minus)}
      <output>{value}</output>
      {button(value + 1, stepperTexts.more(label), Plus)}
    </fieldset>
  );
}
