import { type FormEvent, type ReactNode, useRef } from "react";
import { shoppingTexts } from "./shopping.texts";

interface AddFieldProps {
  onAdd: (text: string) => void;
  /** Another way to say what the ware is, beside the field. */
  children: ReactNode;
}

export function AddField({ onAdd, children }: AddFieldProps) {
  const input = useRef<HTMLInputElement>(null);
  const add = (event: FormEvent) => {
    event.preventDefault();
    const text = input.current?.value.trim();
    if (!input.current || !text) return;
    onAdd(text);
    // The focus stays, for the next one.
    input.current.value = "";
  };
  return (
    <div className="add-ware">
      <form onSubmit={add}>
        <input ref={input} aria-label={shoppingTexts.add} placeholder={shoppingTexts.add} maxLength={200} autoComplete="off" enterKeyHint="done" />
      </form>
      {children}
    </div>
  );
}
