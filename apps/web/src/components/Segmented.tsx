import { useId } from "react";
import "./Segmented.css";

interface SegmentedProps<Value extends string> {
  /** What is chosen, for those who cannot see it. */
  label: string;
  options: readonly { readonly value: Value; readonly text: string }[];
  value: Value;
  onChange: (value: Value) => void;
}

/** One of a few. */
export function Segmented<Value extends string>({ label, options, value, onChange }: SegmentedProps<Value>) {
  const name = useId();
  const index = options.findIndex((option) => option.value === value);
  return (
    <fieldset className="segmented" aria-label={label}>
      <div>
        <span className="segmented-mark" style={{ width: `${100 / options.length}%`, translate: `${index * 100}%` }} />
        {options.map((option) => (
          <label key={option.value}>
            <input type="radio" name={name} checked={option.value === value} onChange={() => onChange(option.value)} />
            {option.text}
          </label>
        ))}
      </div>
    </fieldset>
  );
}
