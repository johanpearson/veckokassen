import { Check } from "lucide-react";
import type { Ref } from "react";
import "./CheckBox.css";

interface CheckBoxProps {
  isChecked: boolean;
  onCheck: (isNowChecked: boolean) => void;
  /** Read aloud instead, when the text beside it says too little. */
  label?: string;
  /** For the focus. */
  boxRef?: Ref<HTMLInputElement> | undefined;
}

/** Goes in a label, together with the text. */
export const CheckBox = ({ isChecked, onCheck, label, boxRef }: CheckBoxProps) => (
  <span className="check-box">
    <input ref={boxRef} type="checkbox" checked={isChecked} aria-label={label} onChange={(event) => onCheck(event.target.checked)} />
    <Check size={18} strokeWidth={3} aria-hidden="true" />
  </span>
);
