import { X } from "lucide-react";
import { type FormEvent, useId, useRef, useState } from "react";
import { Chip } from "./Chip";

interface WareFormProps {
  texts: {
    readonly label: string;
    readonly hint: string;
    readonly example: string;
    readonly add: string;
    readonly remove: (name: string) => string;
    readonly name: (name: string) => string;
  };
  wares: readonly string[];
  /** Returns why it cannot be added. Then the text stays. */
  onAdd: (text: string) => string | undefined;
  onRemove: (name: string) => void;
}

/** The household writes the wares itself. */
export function WareForm({ texts, wares, onAdd, onRemove }: WareFormProps) {
  const id = useId();
  const input = useRef<HTMLInputElement>(null);
  const [problem, setProblem] = useState<string>();

  const add = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const written = input.current?.value.trim().replace(/\s+/gu, " ").toLowerCase() ?? "";
    if (!/\p{L}/u.test(written)) return;
    const found = onAdd(written);
    setProblem(found);
    if (!found) event.currentTarget.reset();
  };
  const remove = (name: string) => {
    onRemove(name);
    setProblem(undefined);
    // The pressed button disappears.
    input.current?.focus();
  };

  return (
    <form className="ware-form small-chips" onSubmit={add}>
      <label htmlFor={id}>{texts.label}</label>
      <p id={`${id}-hint`} className="support">
        {texts.hint}
      </p>
      <div className="ware-row">
        <input ref={input} id={id} maxLength={60} placeholder={texts.example} autoComplete="off" enterKeyHint="done" aria-describedby={`${id}-hint`} />
        <button type="submit" className="mark">
          {texts.add}
        </button>
      </div>
      {problem && <p role="alert">{problem}</p>}
      {wares.length > 0 && (
        <div className="chip-row">
          {wares.map((name) => (
            <Chip key={name} label={texts.remove(name)} onPress={() => remove(name)}>
              {texts.name(name)}
              <X size={14} aria-hidden="true" />
            </Chip>
          ))}
        </div>
      )}
    </form>
  );
}
