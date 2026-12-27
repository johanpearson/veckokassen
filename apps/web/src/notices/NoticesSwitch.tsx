import { useId } from "react";
import { noticesTexts } from "./notices.texts";
import { useNotices } from "./use-notices";

export function NoticesSwitch() {
  const { isOn, problem, change } = useNotices();
  const id = useId();
  return (
    <>
      <div className="link-row">
        <span>
          <strong id={id}>{noticesTexts.title}</strong>
          <span className="support">{noticesTexts.about}</span>
        </span>
        {isOn !== undefined && <button type="button" className="toggle" role="switch" aria-checked={isOn} aria-labelledby={id} onClick={() => void change()} />}
      </div>
      {problem && <p role="alert">{noticesTexts.problems[problem]}</p>}
    </>
  );
}
