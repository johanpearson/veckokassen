import { useRef } from "react";
import { Sheet } from "../design/Sheet";
import type { Family } from "./family";
import { familyTexts } from "./family.texts";
import { Invites } from "./Invites";
import { familyInvites } from "./invite-kind";
import type { InviteList } from "./use-invites";

interface FamilyTopProps extends Omit<InviteList, "kind" | "invites"> {
  /** undefined until it is loaded. */
  family: Family | undefined;
}

/** Who the household is, and the way to invite someone. */
export function FamilyTop({ family, setInvites, reload }: FamilyTopProps) {
  const sheet = useRef<HTMLDialogElement>(null);
  return (
    <>
      <header className="top-field family-top">
        <h1>{family?.name ?? familyTexts.title}</h1>
        {family && (
          <>
            <p>{familyTexts.everyone(family.members)}</p>
            <button type="button" className="top-button" aria-haspopup="dialog" onClick={() => sheet.current?.showModal()}>
              {familyTexts.invitesTitle}
            </button>
          </>
        )}
      </header>
      {/* Not in the header, which makes text white. */}
      {family && (
        <Sheet ref={sheet} title={familyTexts.invitesTitle}>
          <Invites kind={familyInvites} invites={family.invites} setInvites={setInvites} reload={reload} />
        </Sheet>
      )}
    </>
  );
}
