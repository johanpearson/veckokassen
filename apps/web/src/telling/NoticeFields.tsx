import { type RefObject, useId } from "react";
import { longestNotice, tellTexts } from "./tell.texts";
import type { Sending } from "./use-sending";

interface NoticeFieldsProps extends Pick<Sending, "isSending" | "problem"> {
  ref: RefObject<HTMLTextAreaElement | null>;
  /** Before the person changes it. */
  text: string;
}

export function NoticeFields({ ref, text, isSending, problem }: NoticeFieldsProps) {
  const id = useId();
  return (
    <>
      <label htmlFor={id}>{tellTexts.what}</label>
      <textarea ref={ref} id={id} defaultValue={text} maxLength={longestNotice} readOnly={isSending} aria-invalid={problem === "noText"} aria-describedby={`${id}-problem`} />
      <p id={`${id}-problem`} role="alert">
        {problem && tellTexts.problems[problem]}
      </p>
      <button type="submit" className="main-button">
        {isSending ? tellTexts.sending : tellTexts.send}
      </button>
    </>
  );
}
