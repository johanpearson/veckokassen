import type { ReactNode } from "react";
import "./Chip.css";

/** On as many lines as it takes, so that every choice is seen. */
export const ChipRow = ({ label, children }: { label: string; children: ReactNode }) => (
  <fieldset className="chip-row" aria-label={label}>
    {children}
  </fieldset>
);
