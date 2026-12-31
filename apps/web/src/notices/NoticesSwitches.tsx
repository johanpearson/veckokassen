import { useId } from "react";
import { noticesTexts } from "./notices.texts";
import type { NoticeChoices } from "./notice-choices";
import { useNotices } from "./use-notices";

export function NoticesSwitches({ kinds }: { kinds: readonly (keyof NoticeChoices)[] }) {
  const { notices, problem, change, startAgain } = useNotices();
  const choices = notices?.choices;
  const isSilent = notices && !notices.isListening && kinds.some((kind) => notices.choices[kind]);
  const id = useId();
  return (
    <>
      {kinds.map((kind) => (
        <div key={kind} className="link-row">
          <span>
            <strong id={id + kind}>{noticesTexts.choices[kind].title}</strong>
            <span className="support">{noticesTexts.choices[kind].about}</span>
          </span>
          {choices && <button type="button" className="toggle" role="switch" aria-checked={choices[kind]} aria-labelledby={id + kind} onClick={() => change(kind)} />}
        </div>
      ))}
      {isSilent && (
        <div className="link-row">
          <span>{noticesTexts.notListening}</span>
          <button type="button" className="text-button" onClick={startAgain}>
            {noticesTexts.startAgain}
          </button>
        </div>
      )}
      {problem && <p role="alert">{noticesTexts.problems[problem]}</p>}
    </>
  );
}
