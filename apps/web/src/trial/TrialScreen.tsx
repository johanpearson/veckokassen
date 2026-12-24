import { type FormEvent, useState } from "react";
import { checkTexts } from "../check/check.texts";
import { checkUrl } from "../check/check-url";
import { Page } from "../design/Page";
import { LeaveGuard } from "../navigation/LeaveGuard";
import type { Chain } from "./chains";
import { trialTexts } from "./trial.texts";
import { TrialResult } from "./TrialResult";
import { type Outcome, tryStores } from "./try-stores";

/** For issue 78. Remove it with the function prova-primat when Johan has answered. */
export function TrialScreen() {
  const [{ trials, error }, setOutcome] = useState<Outcome>({ trials: [] });
  const [running, setRunning] = useState<Chain>();

  const start = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setOutcome(await tryStores(String(new FormData(event.currentTarget).get("place")), setRunning));
    setRunning(undefined);
  };
  const isOver = trials.length > 0 || error === "failed";

  return (
    <Page title={trialTexts.title} link={<a href={checkUrl}>{checkTexts.back}</a>}>
      <p>{trialTexts.intro}</p>
      <output>{running ? trialTexts.running(running) : error && trialTexts.errors[error]}</output>
      {!isOver && (
        <form className="form" noValidate onSubmit={start}>
          <label htmlFor="place">{trialTexts.place}</label>
          <input id="place" name="place" autoComplete="off" />
          <button type="submit" className="main-button" disabled={running !== undefined}>
            {trialTexts.start}
          </button>
        </form>
      )}
      {running && <LeaveGuard isBusy />}
      {trials.length > 0 && <TrialResult trials={trials} />}
    </Page>
  );
}
