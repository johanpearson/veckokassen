import { useId } from "react";
import "./Segmented.css";

interface SegmentedProps<Value extends string> {
  /** What is chosen, for those who cannot see it. */
  label: string;
  options: readonly { readonly value: Value; readonly text: string; /** Read aloud instead, when the text says too little. */ readonly name?: string }[];
  /** null until one is chosen. */
  value: Value | null;
  /** The id of a text about the choice. */
  describedBy?: string;
  onChange: (value: Value) => void;
}

/** One of a few. */
export function Segmented<Value extends string>({ label, options, value, describedBy, onChange }: SegmentedProps<Value>) {
  const name = useId();
  const index = options.findIndex((option) => option.value === value);
  return (
    <fieldset className="segmented" aria-label={label} aria-describedby={describedBy}>
      <div>
        {index >= 0 && <span className="segmented-mark" style={{ width: `${100 / options.length}%`, translate: `${index * 100}%` }} />}
        {options.map((option) => (
          <label key={option.value}>
            <input type="radio" name={name} aria-label={option.name} checked={option.value === value} onChange={() => onChange(option.value)} />
            {option.text}
          </label>
        ))}
      </div>
    </fieldset>
  );
}
