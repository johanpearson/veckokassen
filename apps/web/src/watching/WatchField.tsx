import { ownWare } from "@veckokassen/domain";
import { type FormEvent, useState } from "react";
import { Surface } from "../components/Surface";
import type { LatestChange } from "../design/latest-change";
import type { Watching } from "./use-watched";
import { watchedTexts } from "./watched.texts";
import type { Saved } from "./watched-wares";

interface WatchFieldProps {
  watching: Watching;
  onLatest: (latest: LatestChange) => void;
}

/** Takes any ware, also one that our own price list does not have. */
export function WatchField({ watching, onLatest }: WatchFieldProps) {
  const [status, setStatus] = useState<Saved | "busy">();
  const watch = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = event.currentTarget;
    const text = String(new FormData(form).get("ware")).trim();
    if (!text || status === "busy") return;
    setStatus("busy");
    // The same name as on the list, without "2".
    const ware = { ware: ownWare(text).product.name, onlyBrand: null };
    const saved = await watching.watch(ware);
    setStatus(saved);
    if (saved !== "saved") return;
    form.reset();
    onLatest({ text: watchedTexts.watched(ware) });
    if (watching.hasStores) void watching.search();
  };
  return (
    <Surface look="milk" className="form-card">
      <form className="form watch-field" onSubmit={watch}>
        <label htmlFor="watched-ware">{watchedTexts.field}</label>
        <div className="add-row">
          <input id="watched-ware" name="ware" maxLength={200} autoComplete="off" enterKeyHint="done" />
          <button type="submit" className="mark">
            {watchedTexts.watch}
          </button>
        </div>
        {(status === "full" || status === "failed") && <p role="alert">{watchedTexts.problems[status]}</p>}
      </form>
    </Surface>
  );
}
