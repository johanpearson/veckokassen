import { useRef, useState } from "react";
import { Sheet } from "../components/Sheet";
import { icons } from "../home/icons";
import type { MemberChange } from "./change-member";
import { ChangeMemberDialog } from "./ChangeMemberDialog";
import type { Member } from "./family";
import { memberMenuTexts } from "./member-menu.texts";

interface MemberMenuProps {
  member: Member;
  /** As in the list. */
  name: string;
  /** Says what was done. The menu can disappear, so the focus must go somewhere else. */
  onDone: (text: string) => void;
}

const changes: readonly MemberChange[] = ["makeOwner", "removeMember"];

/** What the owner can do with someone else who has an account. */
export function MemberMenu({ member, name, onDone }: MemberMenuProps) {
  const sheet = useRef<HTMLDialogElement>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const [change, setChange] = useState<MemberChange>("removeMember");
  const ask = (chosen: MemberChange) => {
    sheet.current?.close();
    setChange(chosen);
    dialog.current?.showModal();
  };
  return (
    <>
      <button type="button" className="more-button" aria-label={memberMenuTexts.open({ name })} aria-haspopup="dialog" onClick={() => sheet.current?.showModal()}>
        <svg viewBox="0 0 24 24" width="24" aria-hidden="true">
          <path d={icons.more} />
        </svg>
      </button>
      <Sheet ref={sheet} title={name}>
        <ul>
          {changes.map((each) => (
            <li key={each}>
              <button type="button" onClick={() => ask(each)}>
                {memberMenuTexts[each]}
              </button>
            </li>
          ))}
        </ul>
      </Sheet>
      <ChangeMemberDialog ref={dialog} change={change} member={member} name={name} onDone={() => onDone(memberMenuTexts.done[change]({ name }))} />
    </>
  );
}
