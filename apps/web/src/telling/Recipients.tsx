import type { Other } from "./others";
import { tellTexts } from "./tell.texts";

interface RecipientsProps {
  others: readonly Other[];
  /** null is everyone. */
  chosen: string | null;
  onChoose: (memberId: string | null) => void;
}

/** Everyone, or one of them. Those who would not get it cannot be chosen. */
export function Recipients({ others, chosen, onChoose }: RecipientsProps) {
  const everyone = { id: null, name: tellTexts.everyone, hears: others.some(({ hears }) => hears) };
  return (
    <fieldset className="recipients">
      <legend>{tellTexts.who}</legend>
      {[everyone, ...others].map(({ id, name, hears }) => (
        <label key={id} className="tick">
          <input type="radio" name="recipient" checked={id === chosen} disabled={!hears} onChange={() => onChoose(id)} />
          <span>
            {name} {id !== null && !hears && <span className="support">{tellTexts.hearsNot}</span>}
          </span>
        </label>
      ))}
    </fieldset>
  );
}
