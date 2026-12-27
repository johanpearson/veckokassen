import { type FormEvent, useEffect, useId, useRef, useState } from "react";
import { Sheet } from "../design/Sheet";
import { listsTexts } from "./lists.texts";

interface ListNameSheetProps {
  title: string;
  /** What the button says. */
  action: string;
  /** Before, when the list has one. */
  name?: string;
  onSave: (name: string) => void;
  onClose: () => void;
}

/** What a new list is called, or a new name for one. */
export function ListNameSheet({ title, action, name, onSave, onClose }: ListNameSheetProps) {
  const [lacksName, setLacksName] = useState(false);
  const sheet = useRef<HTMLDialogElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const id = useId();
  useEffect(() => sheet.current?.showModal(), []);
  const submit = (event: FormEvent) => {
    event.preventDefault();
    const written = input.current?.value.trim();
    if (!written) {
      setLacksName(true);
      input.current?.focus();
      return;
    }
    // First, so that the focus is back on the list.
    sheet.current?.close();
    onSave(written);
  };
  return (
    <Sheet ref={sheet} title={title} onClose={onClose}>
      <form className="form" onSubmit={submit}>
        <label htmlFor={id}>{listsTexts.name}</label>
        <input ref={input} id={id} defaultValue={name} placeholder={listsTexts.example} maxLength={40} autoComplete="off" enterKeyHint="done" aria-invalid={lacksName} aria-describedby={`${id}-problem`} />
        <p id={`${id}-problem`} role="alert">
          {lacksName && listsTexts.noName}
        </p>
        <button type="submit" className="main-button">
          {action}
        </button>
      </form>
    </Sheet>
  );
}
