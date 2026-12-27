import { type FormEvent, useRef } from "react";
import { shoppingTexts } from "./shopping.texts";

export function AddField({ onAdd }: { onAdd: (text: string) => void }) {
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
    <form className="add-ware" onSubmit={add}>
      <input ref={input} aria-label={shoppingTexts.add} placeholder={shoppingTexts.add} maxLength={200} autoComplete="off" enterKeyHint="done" />
    </form>
  );
}
