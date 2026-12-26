import { type KeyboardEvent, useEffect, useRef, useState } from "react";
import { profileTexts } from "./profile.texts";

/** Saved when the person leaves the field. The database has the same limit, see supabase/migrations/20270101100000_profile.sql. */
export function NameField({ name, onChange }: { name: string; onChange: (name: string) => void }) {
  const [text, setText] = useState(name);
  const save = () => {
    if (text.trim() !== name) onChange(text.trim());
  };
  // The phone's own back takes the field away without leaving it first.
  const lastSave = useRef(save);
  useEffect(() => {
    lastSave.current = save;
  });
  useEffect(() => () => lastSave.current(), []);
  const leaveOnEnter = ({ key, currentTarget }: KeyboardEvent<HTMLInputElement>) => key === "Enter" && currentTarget.blur();
  return (
    <div className="form">
      <label htmlFor="name">{profileTexts.name}</label>
      <input id="name" value={text} maxLength={40} autoComplete="name" onChange={({ target }) => setText(target.value)} onBlur={save} onKeyDown={leaveOnEnter} />
    </div>
  );
}
