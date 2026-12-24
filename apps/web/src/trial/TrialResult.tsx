import { useState } from "react";
import { LeaveGuard } from "../navigation/LeaveGuard";
import { type ChainTrial, matchesIn } from "./matches";
import { summaryOf, type Wrong, wrongKey } from "./trial-summary";
import { trialTexts } from "./trial.texts";
import { TrialRow } from "./TrialRow";

export function TrialResult({ trials }: { trials: readonly ChainTrial[] }) {
  const [wrong, setWrong] = useState<Wrong>(new Set());
  const toggle = (key: string) => setWrong(new Set(wrong.has(key) ? [...wrong].filter((other) => other !== key) : [...wrong, key]));

  return (
    <>
      <section className="check-group" aria-label={trialTexts.summary}>
        <h2>{trialTexts.summary}</h2>
        {trials.some(({ stopped, isUsedUp }) => stopped ?? isUsedUp) && <p role="alert">{trialTexts.stoppedEarly}</p>}
        <p>{trialTexts.copy}</p>
        <div className="account-id">
          {summaryOf(trials, wrong).map((line) => (
            <p key={line}>{line}</p>
          ))}
        </div>
        <a className="source" href="https://primat.nu" target="_blank" rel="noreferrer">
          {trialTexts.attribution}
        </a>
      </section>
      {trials.map((trial) => (
        <section key={trial.chain} className="check-group" aria-label={trialTexts.chain(trial.chain)}>
          <h2>{trialTexts.chain(trial.chain)}</h2>
          <p className="support">{trial.store?.name ?? trialTexts.noStore}</p>
          <ul className="rows">
            {matchesIn(trial).map((match) => {
              const key = wrongKey(trial.chain, match.ware);
              return <TrialRow key={key} match={match} isWrong={wrong.has(key)} onToggle={() => toggle(key)} />;
            })}
          </ul>
        </section>
      ))}
      <LeaveGuard isBusy={false} />
    </>
  );
}
