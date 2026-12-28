import { type FormEvent, useEffect, useRef, useState } from "react";
import { Sheet } from "../components/Sheet";
import { NoticeFields } from "./NoticeFields";
import type { Other } from "./others";
import { Recipients } from "./Recipients";
import { tellTexts } from "./tell.texts";
import { useSending } from "./use-sending";
import type { Telling } from "./use-telling";

interface TellSheetProps extends Pick<Telling, "changes"> {
  listId: string | undefined;
  others: readonly Other[];
  onTold: (text: string) => void;
  onClose: () => void;
}

export function TellSheet({ listId, changes, others, onTold, onClose }: TellSheetProps) {
  const sheet = useRef<HTMLDialogElement>(null);
  const input = useRef<HTMLTextAreaElement>(null);
  const [memberId, setMemberId] = useState<string | null>(null);
  /** What the person has seen. */
  const [told] = useState(changes);
  const { isSending, problem, send } = useSending({ listId, told, others });
  useEffect(() => sheet.current?.showModal(), []);
  const canSend = others.some(({ hears }) => hears);
  const submit = async (event: FormEvent) => {
    event.preventDefault();
    const written = input.current?.value.trim() ?? "";
    if (!written) input.current?.focus();
    const text = await send(memberId, written);
    if (!text) return;
    // First, so that the focus is back on the screen.
    sheet.current?.close();
    onTold(text);
  };
  return (
    <Sheet ref={sheet} title={tellTexts.title} isBusy={isSending} onClose={onClose}>
      <form className="form" onSubmit={(event) => void submit(event)}>
        <Recipients others={others} chosen={memberId} onChoose={setMemberId} />
        {canSend ? <NoticeFields ref={input} text={tellTexts.notice(told)} isSending={isSending} problem={problem} /> : <p>{tellTexts.nobodyHears}</p>}
      </form>
    </Sheet>
  );
}
