import type { ReactNode } from "react";
import "./Chip.css";

interface ChipProps {
  children: ReactNode;
  /** Left out for a chip that is not a choice, such as one that leads somewhere. */
  isChosen?: boolean;
  onPress: () => void;
}

export const Chip = ({ children, isChosen, onPress }: ChipProps) => (
  <button type="button" className="chip" aria-pressed={isChosen} onClick={onPress}>
    {children}
  </button>
);
