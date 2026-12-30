import type { ReactNode } from "react";
import "./Guide.css";
import { guideAfter, type GuideStep } from "./guide";
import { Progress } from "./Progress";
import { type Move, useMove } from "./use-move";

/** What each step gets. */
export interface StepProps {
  readonly step: GuideStep;
  readonly onMove: Move;
}

interface StepFrameProps extends StepProps {
  title: string;
  intro: string;
  next: string;
  /** For a step that can be left without an answer. */
  skip?: string;
  /** false while the answers are being fetched. */
  isReady?: boolean;
  /** Waits until the answers are saved, and tells why it is too early to go on. */
  check?: () => Promise<string | undefined>;
  /** Floats above the buttons. */
  bottom?: ReactNode;
  children: ReactNode;
}

/** The frame of a question in the guide. */
export function StepFrame({ step, onMove, title, intro, next, skip, isReady = true, check, bottom, children }: StepFrameProps) {
  const { problem, move } = useMove(onMove);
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
          {problem && <p role="alert">{problem}</p>}
          <button type="button" className="main-button" disabled={!isReady} onClick={() => move(guideAfter(step), check)}>
            {next}
          </button>
          {skip && (
            <button type="button" className="text-button" onClick={() => move(guideAfter(step))}>
              {skip}
            </button>
          )}
        </div>
      </main>
      {bottom}
    </div>
  );
}
