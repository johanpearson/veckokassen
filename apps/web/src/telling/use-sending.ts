import { useState } from "react";
import { forgetTold } from "../shopping/phone-list";
import type { Other } from "./others";
import { sendNotice } from "./send-notice";
import { tellTexts } from "./tell.texts";
import type { Telling } from "./use-telling";

interface About {
  readonly listId: string | undefined;
  readonly told: Telling["changes"];
  readonly others: readonly Other[];
}

export function useSending({ listId, told, others }: About) {
  const [isSending, setIsSending] = useState(false);
  const [problem, setProblem] = useState<keyof typeof tellTexts.problems>();
  /** What to say when it has reached somebody. undefined when it has not, and then the changes are kept. */
  const send = async (memberId: string | null, text: string) => {
    // The button is not disabled, because it would lose its focus.
    if (isSending) return undefined;
    if (!text) return void setProblem("noText");
    setIsSending(true);
    setProblem(undefined);
    const answer = await sendNotice({ listId: listId ?? null, memberId, text });
    setIsSending(false);
    if ("problem" in answer) return void setProblem(answer.problem);
    forgetTold([...told.added, ...told.removed]);
    const asked = others.filter(({ id }) => memberId === null || id === memberId);
    const namesOf = (isReached: boolean) => asked.filter(({ id }) => answer.reached.includes(id) === isReached).map(({ name }) => name);
    return tellTexts.told(namesOf(true), namesOf(false));
  };
  return { isSending, problem, send };
}
export type Sending = ReturnType<typeof useSending>;
