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
  const button = (next: number, name: string, path: string) => {
    const isOutside = next < min || next > max;
    return (
      // Not disabled, because the button would lose its focus.
      <button type="button" aria-label={name} aria-disabled={isOutside} onClick={() => isOutside || onChange(next)}>
        <svg viewBox="0 0 20 20" width="20" aria-hidden="true">
          <path d={path} />
        </svg>
      </button>
    );
  };
  return (
    <fieldset className="choice-row" aria-label={label}>
      <span>{label}</span>
      {button(value - 1, stepperTexts.fewer(label), "M4 10H16")}
      <output>{value}</output>
      {button(value + 1, stepperTexts.more(label), "M4 10H16M10 4V16")}
    </fieldset>
  );
}
