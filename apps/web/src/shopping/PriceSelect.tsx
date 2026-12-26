import { useId } from "react";

interface PriceSelectProps {
  label: string;
  /** Shown until something is chosen. */
  empty: string;
  options: readonly (readonly [value: string, text: string])[];
  /** "" when nothing is chosen. */
  value: string;
  isBusy: boolean;
  onChoose: (value: string) => void;
}

export function PriceSelect({ label, empty, options, value, isBusy, onChoose }: PriceSelectProps) {
  const id = useId();
  return (
    <div className="form">
      <label htmlFor={id}>{label}</label>
      <select id={id} value={value} disabled={isBusy} onChange={({ target }) => onChoose(target.value)}>
        <option value="" disabled>
          {empty}
        </option>
        {options.map(([key, text]) => (
          <option key={key} value={key}>
            {text}
          </option>
        ))}
      </select>
    </div>
  );
}
