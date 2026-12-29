import { X } from "lucide-react";
import { type FormEvent, useId, useRef } from "react";
import { Chip } from "../components/Chip";
import type { ExclusionChange } from "./exclusions";
import { exclusionsTexts } from "./exclusions.texts";

interface DislikeFormProps {
  dislikes: readonly string[];
  onChange: (change: ExclusionChange) => void;
}

/** The household writes the wares itself. The database has the same limits, see supabase/migrations/20261225140000_exclusions.sql. */
export function DislikeForm({ dislikes, onChange }: DislikeFormProps) {
  const id = useId();
  const input = useRef<HTMLInputElement>(null);
  const change = (name: string, isExcluded: boolean) => onChange({ ware: { kind: "dislike", name }, isExcluded });

  const add = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const written = input.current?.value.trim().replace(/\s+/gu, " ").toLowerCase() ?? "";
    if (!/\p{L}/u.test(written)) return;
    change(written, true);
    event.currentTarget.reset();
  };
  const remove = (name: string) => {
    change(name, false);
    // The pressed button disappears.
    input.current?.focus();
  };

  return (
    <form className="dislikes small-chips" onSubmit={add}>
      <label htmlFor={id}>{exclusionsTexts.dislikes}</label>
      <p id={`${id}-hint`} className="support">
        {exclusionsTexts.dislikesHint}
      </p>
      <div className="dislike-row">
        <input ref={input} id={id} maxLength={60} placeholder={exclusionsTexts.example} autoComplete="off" enterKeyHint="done" aria-describedby={`${id}-hint`} />
        <button type="submit" className="mark">
          {exclusionsTexts.add}
        </button>
      </div>
      {dislikes.length > 0 && (
        <div className="chip-row">
          {dislikes.map((name) => (
            <Chip key={name} label={exclusionsTexts.remove(name)} onPress={() => remove(name)}>
              {exclusionsTexts.name(name)}
              <X size={14} aria-hidden="true" />
            </Chip>
          ))}
        </div>
      )}
    </form>
  );
}
