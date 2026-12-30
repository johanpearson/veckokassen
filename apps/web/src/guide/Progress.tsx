import { ChevronLeft } from "lucide-react";
import { type GuideStep, guideSteps, stepBefore } from "./guide";
import { guideTexts } from "./guide.texts";

const questions = guideSteps.filter((step) => step !== "summary");

/** How far the person has come, and the way back. */
export function Progress({ step, onBack }: { step: GuideStep; onBack: (to: GuideStep) => void }) {
  const index = guideSteps.indexOf(step);
  const before = stepBefore(step);
  return (
    <>
      <div className="top-bar">
        {before && (
          <button type="button" className="text-button" onClick={() => onBack(before)}>
            <ChevronLeft size={20} aria-hidden="true" />
            {guideTexts.back}
          </button>
        )}
        <span className="support">{guideTexts.step(index + 1)}</span>
      </div>
      <div className="guide-progress" aria-hidden="true">
        {questions.map((each, at) => (
          <span key={each} className={at <= index ? "is-reached" : ""} />
        ))}
      </div>
    </>
  );
}
