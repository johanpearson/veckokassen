import type { ReactNode } from "react";
import { Surface } from "../components/Surface";
import { familyTexts } from "./family.texts";
import type { Refusal } from "./join";
import { useCodeForm } from "./use-code-form";

interface CodeFormProps {
  /** From the link, if there was one. */
  code: string | undefined;
  /** What the button says. */
  action: string;
  /** See useCodeForm. */
  send: (field: (name: string) => string) => Promise<Refusal | void>;
  /** More fields. */
  children?: ReactNode;
}

export function CodeForm({ code, action, send, children }: CodeFormProps) {
  const { refusal, busy, submit } = useCodeForm(send);
  return (
    <form className="form join" noValidate onSubmit={submit}>
      <Surface look="milk" className="form-card">
        <label htmlFor="code">{familyTexts.code}</label>
        <input id="code" name="code" defaultValue={code} autoCapitalize="characters" autoComplete="off" spellCheck={false} />
        {children}
      </Surface>
      {refusal && (
        <p role="alert" className="error">
          {familyTexts.refusals[refusal]}
        </p>
      )}
      <button type="submit" className="main-button" disabled={busy}>
        {action}
      </button>
    </form>
  );
}
