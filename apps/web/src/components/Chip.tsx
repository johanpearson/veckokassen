import type { ReactNode } from "react";
import "./Chip.css";

interface ChipProps {
  children: ReactNode;
  /** Read aloud instead, when the text says too little. */
  label?: string;
  /** Left out for a chip that is not a choice, such as one that leads somewhere. */
  isChosen?: boolean;
  onPress: () => void;
}

export const Chip = ({ children, label, isChosen, onPress }: ChipProps) => (
  <button type="button" className="chip" aria-label={label} aria-pressed={isChosen} onClick={onPress}>
    {children}
  </button>
);
