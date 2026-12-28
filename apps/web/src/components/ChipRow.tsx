import type { ReactNode } from "react";
import "./Chip.css";

/** Scrolls sideways when the chips are wider than the screen. */
export const ChipRow = ({ label, children }: { label: string; children: ReactNode }) => (
  <fieldset className="chip-row" aria-label={label}>
    {children}
  </fieldset>
);
