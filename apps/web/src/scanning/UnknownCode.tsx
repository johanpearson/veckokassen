import { type FormEvent, useId, useRef, useState } from "react";
import type { ListRow } from "../shopping/list-rows";
import type { ListStore } from "../shopping/list-stores";
import { rowPurchase } from "../shopping/on-list";
import { ownText } from "../shopping/own-ware.texts";
import { shoppingTexts } from "../shopping/shopping.texts";
import { scanTexts } from "./scan.texts";

interface UnknownCodeProps {
  toBuy: readonly ListRow[];
  store: ListStore | undefined;
  onChoose: (row: ListRow) => void;
  onWrite: (text: string) => void;
}

/** Asks what the ware is. */
export function UnknownCode({ toBuy, store, onChoose, onWrite }: UnknownCodeProps) {
  const [lacksWare, setLacksWare] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  const id = useId();
  const left = toBuy.filter(({ isChecked }) => !isChecked);
  const submit = (event: FormEvent) => {
    event.preventDefault();
    const text = input.current?.value.trim();
    if (text) return onWrite(text);
    setLacksWare(true);
    input.current?.focus();
  };
  return (
    <>
      <p>{scanTexts.remembers}</p>
      <form className="form" onSubmit={submit}>
        <label htmlFor={id}>{scanTexts.whatIsIt}</label>
        <input ref={input} id={id} placeholder={scanTexts.example} maxLength={200} autoComplete="off" enterKeyHint="done" aria-invalid={lacksWare} aria-describedby={`${id}-problem`} />
        <p id={`${id}-problem`} role="alert">
          {lacksWare && scanTexts.noWare}
        </p>
        <button type="submit" className="main-button">
          {scanTexts.toBasket}
        </button>
      </form>
      {left.length > 0 && (
        <section aria-labelledby={`${id}-list`}>
          <h3 id={`${id}-list`}>{scanTexts.orChoose}</h3>
          <ul>
            {left.map((row) => (
              <li key={row.key}>
                <button type="button" className="two-lines" onClick={() => onChoose(row)}>
                  {shoppingTexts.itemTitle(row.item, shoppingTexts.rowQuantity(row, rowPurchase(row, store)))} {ownText(row) && <span className="support">{ownText(row)}</span>}
                </button>
              </li>
            ))}
          </ul>
        </section>
      )}
    </>
  );
}
