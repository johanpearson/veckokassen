import { type FormEvent, useId, useRef } from "react";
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
    <form className="dislikes" onSubmit={add}>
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
        <div className="chips">
          {dislikes.map((name) => (
            <button key={name} type="button" className="removable" aria-label={exclusionsTexts.remove(name)} onClick={() => remove(name)}>
              {exclusionsTexts.name(name)}
              <svg viewBox="0 0 20 20" width="14" aria-hidden="true">
                <path d="M4 4L16 16M16 4L4 16" />
              </svg>
            </button>
          ))}
        </div>
      )}
    </form>
  );
}
