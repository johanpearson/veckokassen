import { type FormEvent, type ReactNode, useRef } from "react";
import "../components/Surface.css";
import "./AddField.css";
import { shoppingTexts } from "./shopping.texts";

interface AddFieldProps {
  onAdd: (text: string) => void;
  /** Another way to say what the ware is, beside the field. */
  children: ReactNode;
}

/** Above the dock, near the thumb. */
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
    <section className="add-ware surface-glass" aria-label={shoppingTexts.newWare}>
      <form onSubmit={add}>
        {/* Not "done", which closes the keyboard. */}
        <input ref={input} aria-label={shoppingTexts.add} placeholder={shoppingTexts.add} maxLength={200} autoComplete="off" enterKeyHint="enter" />
      </form>
      {children}
    </section>
  );
}
