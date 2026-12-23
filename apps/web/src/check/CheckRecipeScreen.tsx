import { useState } from "react";
import { Page } from "../design/Page";
import { LeaveGuard } from "../navigation/LeaveGuard";
import { SourceLink } from "../recipes/SourceLink";
import { checkTexts } from "./check.texts";
import { checkUrl } from "./check-url";
import { checkOf } from "./check-of";
import { CheckRow } from "./CheckRow";
import { type CheckedRow, rowsToCheck } from "./rows-to-check";
import { saveCheck } from "./save-check";
import type { Check, CheckedRecipe } from "./sample";

interface CheckRecipeScreenProps {
  recipe: CheckedRecipe;
  onSaved: (check: Check) => void;
}

export function CheckRecipeScreen({ recipe, onSaved }: CheckRecipeScreenProps) {
  const [first] = useState(() => rowsToCheck(recipe));
  const [rows, setRows] = useState<readonly CheckedRow[]>(first);
  const [status, setStatus] = useState<"saving" | "conflict" | "failed">();
  const isSaving = status === "saving";
  const check = checkOf(rows);

  const toggle = (toggled: CheckedRow) => setRows(rows.map((row) => (row === toggled ? { ...row, isWrong: !row.isWrong } : row)));
  const save = async () => {
    setStatus("saving");
    const result = await saveCheck(recipe, check);
    if (result === "saved") onSaved(check);
    else setStatus(result);
  };

  return (
    <Page title={recipe.title} link={<a href={checkUrl}>{checkTexts.back}</a>}>
      {recipe.url && <SourceLink url={recipe.url} />}
      <p>{checkTexts.explanation}</p>
      <ul className="rows" inert={isSaving}>
        {rows.map((row, index) => (
          <CheckRow key={index} row={row} onToggle={() => toggle(row)} />
        ))}
      </ul>
      <output className="left">{status && checkTexts[status]}</output>
      <button type="button" className="main-button" disabled={isSaving} onClick={save}>
        {check.wrong.length > 0 ? checkTexts.restIsRight : checkTexts.allRight}
      </button>
      {(isSaving || rows !== first) && <LeaveGuard isBusy={isSaving} />}
    </Page>
  );
}
