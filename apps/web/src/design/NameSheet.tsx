import { type FormEvent, useEffect, useId, useRef, useState } from "react";
import { Sheet } from "../components/Sheet";

interface NameSheetProps {
  title: string;
  texts: {
    /** Over the field. */
    readonly name: string;
    readonly example: string;
    readonly noName: string;
  };
  /** What the button says. */
  action: string;
  /** Before, when there is one. */
  name?: string;
  onSave: (name: string) => void;
  onClose: () => void;
}

/** What something new is called, or a new name for it. */
export function NameSheet({ title, texts, action, name, onSave, onClose }: NameSheetProps) {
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
    // First, so that the focus is back on the screen.
    sheet.current?.close();
    onSave(written);
  };
  return (
    <Sheet ref={sheet} title={title} onClose={onClose}>
      <form className="form" onSubmit={submit}>
        <label htmlFor={id}>{texts.name}</label>
        <input ref={input} id={id} defaultValue={name} placeholder={texts.example} maxLength={40} autoComplete="off" enterKeyHint="done" aria-invalid={lacksName} aria-describedby={`${id}-problem`} />
        <p id={`${id}-problem`} role="alert">
          {lacksName && texts.noName}
        </p>
        <button type="submit" className="main-button">
          {action}
        </button>
      </form>
    </Sheet>
  );
}
