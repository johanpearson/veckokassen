import { useState } from "react";
import { CheckRow } from "../check/CheckRow";
import type { CheckedRow } from "../check/rows-to-check";
import { LeaveGuard } from "../navigation/LeaveGuard";
import { SourceLink } from "../recipes/SourceLink";
import { rowsOf } from "./rows-of";
import { summaryOf } from "./trial-summary";
import { trialTexts } from "./trial.texts";
import type { Trial } from "./try-receptapi";

export function TrialResult({ trial }: { trial: Trial }) {
  const [rows, setRows] = useState(() => rowsOf(trial));
  const toggle = (toggled: CheckedRow) => setRows(rows.map((list) => list.map((row) => (row === toggled ? { ...row, isWrong: !row.isWrong } : row))));

  return (
    <>
      <section className="check-group" aria-label={trialTexts.summary}>
        <h2>{trialTexts.summary}</h2>
        {trial.stopped && <p role="alert">{trialTexts.noRetry}</p>}
        <p>{trialTexts.copy}</p>
        <div className="account-id">
          {summaryOf(trial, rows).map((line) => (
            <p key={line}>{line}</p>
          ))}
        </div>
        <a className="source" href="https://receptapi.se" target="_blank" rel="noreferrer">
          {trialTexts.attribution}
        </a>
      </section>
      {trial.recipes.map(({ id, title, url }, index) => (
        <section key={id} className="check-group" aria-label={title}>
          <h2>{title}</h2>
          <SourceLink url={url} />
          <ul className="rows">
            {rows[index]?.map((row, place) => (
              <CheckRow key={place} row={row} onToggle={() => toggle(row)} />
            ))}
          </ul>
        </section>
      ))}
      <LeaveGuard isBusy={false} />
    </>
  );
}
