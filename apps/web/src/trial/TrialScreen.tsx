import { useState } from "react";
import { checkTexts } from "../check/check.texts";
import { checkUrl } from "../check/check-url";
import { Page } from "../design/Page";
import { LeaveGuard } from "../navigation/LeaveGuard";
import { trialTexts } from "./trial.texts";
import { TrialResult } from "./TrialResult";
import { type Trial, type TrialError, tryReceptApi } from "./try-receptapi";

/** For issue 62. Remove it with the function prova-receptapi when Johan has answered. */
export function TrialScreen() {
  const [trial, setTrial] = useState<Trial | TrialError | "running">();
  const start = async () => {
    setTrial("running");
    setTrial(await tryReceptApi());
  };

  return (
    <Page title={trialTexts.title} link={<a href={checkUrl}>{checkTexts.back}</a>}>
      <p>{trialTexts.intro}</p>
      {typeof trial === "object" ? (
        <TrialResult trial={trial} />
      ) : (
        <>
          <output>{trial && (trial === "running" ? trialTexts.running : trialTexts.errors[trial])}</output>
          {trial !== "failed" && (
            <button type="button" className="main-button" disabled={trial === "running"} onClick={start}>
              {trialTexts.start}
            </button>
          )}
          {trial === "running" && <LeaveGuard isBusy />}
        </>
      )}
    </Page>
  );
}
