import { type ReactNode, useLayoutEffect, useState } from "react";
import "./Guide.css";
import { type Guide, guideAfter, type GuideStep } from "./guide";
import { guideTexts } from "./guide.texts";
import { Progress } from "./Progress";

/** What each step gets. */
export interface StepProps {
  readonly step: GuideStep;
  /** Saves where the household is. false when that did not work. */
  readonly onMove: (to: Guide) => Promise<boolean>;
}

interface StepFrameProps extends StepProps {
  title: string;
  intro: string;
  next: string;
  /** For a step that can be left without an answer. */
  skip?: string;
  /** Why it is too early to press next. */
  problem?: string | undefined;
  children: ReactNode;
}

/** The frame of a question in the guide. */
export function StepFrame({ step, onMove, title, intro, next, skip, problem, children }: StepFrameProps) {
  const [status, setStatus] = useState<string>();
  const [isBusy, setIsBusy] = useState(false);
  useLayoutEffect(() => {
    window.scrollTo(0, 0);
    // The pressed button is gone, so a screen reader starts from the top of the new step.
    document.getElementById("root")?.focus({ preventScroll: true });
  }, []);

  const move = async (to: Guide) => {
    if (isBusy) return;
    setIsBusy(true);
    setStatus(undefined);
    if (await onMove(to)) return;
    setIsBusy(false);
    setStatus(guideTexts.notSaved);
  };
  const goOn = () => (problem ? setStatus(problem) : move(guideAfter(step)));

  return (
    <div className="page guide">
      <header className="top-field">
        <Progress step={step} onBack={move} />
        <h1>{title}</h1>
        <p>{intro}</p>
      </header>
      <main className="content">
        {children}
        <div className="guide-buttons">
          {status && <p role="alert">{status}</p>}
          <button type="button" className="main-button" onClick={goOn}>
            {next}
          </button>
          {skip && (
            <button type="button" className="text-button" onClick={() => move(guideAfter(step))}>
              {skip}
            </button>
          )}
        </div>
      </main>
    </div>
  );
}
