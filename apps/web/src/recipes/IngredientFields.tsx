import { unitNames } from "@veckokassen/domain";
import { useId } from "react";
import { importedTexts } from "./imported.texts";
import "./IngredientFields.css";
import { type IngredientDraft, whatIsMissing } from "./ingredient-draft";
import { Unsure } from "./Unsure";

interface IngredientFieldsProps {
  row: IngredientDraft;
  onChange: (next: IngredientDraft) => void;
}

export function IngredientFields({ row, onChange }: IngredientFieldsProps) {
  const id = useId();
  const missing = whatIsMissing(row);
  const describe = (isInvalid: boolean) => ({ "aria-invalid": isInvalid, "aria-describedby": isInvalid ? `${id}-missing` : undefined });
  return (
    <fieldset className="ingredient-fields">
      <legend>{row.original}</legend>
      {missing && <Unsure id={`${id}-missing`}>{importedTexts.missing[missing]}</Unsure>}
      <label htmlFor={`${id}-item`}>{importedTexts.item}</label>
      <input id={`${id}-item`} autoCapitalize="none" value={row.item} {...describe(missing === "item")} onChange={({ target }) => onChange({ ...row, item: target.value })} />
      <div className="field-pair">
        <div>
          <label htmlFor={`${id}-amount`}>{importedTexts.amount}</label>
          <input
            id={`${id}-amount`}
            inputMode="decimal"
            value={row.amount}
            {...describe(missing === "amount" || missing === "badAmount")}
            onChange={({ target }) => onChange({ ...row, amount: target.value })}
          />
        </div>
        <div>
          <label htmlFor={`${id}-unit`}>{importedTexts.unit}</label>
          <select id={`${id}-unit`} value={row.unit} {...describe(missing === "unit")} onChange={({ target }) => onChange({ ...row, unit: unitNames.find((unit) => unit === target.value) ?? "" })}>
            <option value="">{importedTexts.chooseUnit}</option>
            {unitNames.map((unit) => (
              <option key={unit}>{unit}</option>
            ))}
          </select>
        </div>
      </div>
    </fieldset>
  );
}
