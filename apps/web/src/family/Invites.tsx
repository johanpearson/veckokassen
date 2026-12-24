import { useRef } from "react";
import type { Invite } from "./family";
import { familyTexts } from "./family.texts";
import { InviteRow } from "./InviteRow";
import { InviteStatus } from "./InviteStatus";
import { useInvites } from "./use-invites";

export function Invites({ invites, reload }: { invites: readonly Invite[]; reload: () => Promise<void> }) {
  const { outcome, created, create, share, revoke } = useInvites(reload);
  const inviteButton = useRef<HTMLButtonElement>(null);
  const revokeAndMove = async (invite: Invite) => {
    await revoke(invite);
    // The pressed button disappears.
    inviteButton.current?.focus();
  };
  return (
    <>
      <h2>{familyTexts.invitesTitle}</h2>
      <p>{familyTexts.explanation}</p>
      {invites.length > 0 && (
        <ul className="family-list" aria-label={familyTexts.invites}>
          {invites.map((invite) => (
            <InviteRow key={invite.id} invite={invite} created={created.find(({ id }) => id === invite.id)} onShare={share} onRevoke={() => revokeAndMove(invite)} />
          ))}
        </ul>
      )}
      <InviteStatus outcome={outcome} />
      <button ref={inviteButton} type="button" className="main-button" onClick={create}>
        {familyTexts.invite}
      </button>
    </>
  );
}
