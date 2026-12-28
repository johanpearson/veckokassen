import { useId } from "react";
import { noticesTexts } from "./notices.texts";
import type { NoticeChoices } from "./phone-notices";
import { useNotices } from "./use-notices";

export function NoticesSwitches({ kinds }: { kinds: readonly (keyof NoticeChoices)[] }) {
  const { choices, problem, change } = useNotices();
  const id = useId();
  return (
    <>
      {kinds.map((kind) => (
        <div key={kind} className="link-row">
          <span>
            <strong id={id + kind}>{noticesTexts.choices[kind].title}</strong>
            <span className="support">{noticesTexts.choices[kind].about}</span>
          </span>
          {choices && <button type="button" className="toggle" role="switch" aria-checked={choices[kind]} aria-labelledby={id + kind} onClick={() => void change(kind)} />}
        </div>
      ))}
      {problem && <p role="alert">{noticesTexts.problems[problem]}</p>}
    </>
  );
}
