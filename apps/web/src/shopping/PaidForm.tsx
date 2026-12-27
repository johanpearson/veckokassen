import { type FormEvent, useId, useRef, useState } from "react";
import type { CorrectableWare } from "./correctable-ware";
import { correctPriceTexts } from "./correct-price.texts";
import type { PriceSource } from "./list-stores";
import { paidKronor } from "./paid-kronor";

interface PaidFormProps {
  ware: CorrectableWare;
  source: PriceSource;
  isBusy: boolean;
  /** For one package. undefined takes the price away. false when it was not saved. */
  onSave: (kronor: number | undefined) => Promise<boolean>;
}

export function PaidForm({ ware, source, isBusy, onSave }: PaidFormProps) {
  const [problem, setProblem] = useState<"wrong" | "notSaved">();
  const input = useRef<HTMLInputElement>(null);
  const id = useId();
  const save = async (kronor: number | undefined) => {
    if (isBusy) return;
    setProblem(undefined);
    if (!(await onSave(kronor))) setProblem("notSaved");
  };
  const submit = (event: FormEvent) => {
    event.preventDefault();
    const kronor = paidKronor(input.current?.value ?? "");
    if (kronor !== undefined) return void save(kronor);
    setProblem("wrong");
    input.current?.focus();
  };
  return (
    <form className="form" onSubmit={submit}>
      <p>{correctPriceTexts.about(ware, source)}</p>
      <label htmlFor={id}>{correctPriceTexts.whatPaid(ware)}</label>
      <input ref={input} id={id} defaultValue={correctPriceTexts.paid(ware)} inputMode="decimal" autoComplete="off" readOnly={isBusy} aria-invalid={problem === "wrong"} aria-describedby={`${id}-problem`} />
      <p id={`${id}-problem`} role="alert">
        {problem && correctPriceTexts[problem]}
      </p>
      <button type="submit" className="main-button">
        {correctPriceTexts.save}
      </button>
      {ware.paid !== undefined && (
        <button type="button" className="text-button" onClick={() => save(undefined)}>
          {correctPriceTexts.remove}
        </button>
      )}
    </form>
  );
}
