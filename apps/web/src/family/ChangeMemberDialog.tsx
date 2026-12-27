import { type RefObject, useState } from "react";
import { ConfirmDialog } from "../design/ConfirmDialog";
import { changeMember, type MemberChange } from "./change-member";
import type { Member } from "./family";
import { memberMenuTexts } from "./member-menu.texts";

const { statuses } = memberMenuTexts;

interface ChangeMemberDialogProps {
  /** Open it with showModal. */
  ref: RefObject<HTMLDialogElement | null>;
  change: MemberChange;
  member: Member;
  /** As in the list. */
  name: string;
  onDone: () => void;
}

export function ChangeMemberDialog({ ref, change, member, name, onDone }: ChangeMemberDialogProps) {
  const [status, setStatus] = useState<keyof typeof statuses>();
  const confirm = async () => {
    // The button is not disabled, because it would lose its focus.
    if (status === "busy") return;
    setStatus("busy");
    if (!(await changeMember(change, member))) return setStatus("notDone");
    ref.current?.close();
    onDone();
  };
  const texts = {
    question: memberMenuTexts.question[change]({ name }),
    explanation: memberMenuTexts.explanation[change]({ name }),
    confirm: memberMenuTexts.confirm[change],
    cancel: memberMenuTexts.cancel,
  };
  return <ConfirmDialog ref={ref} texts={texts} status={status && statuses[status]} isBusy={status === "busy"} onConfirm={confirm} onClose={() => setStatus(undefined)} />;
}
