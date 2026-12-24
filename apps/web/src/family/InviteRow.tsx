import type { NewInvite } from "./create-invite";
import type { Invite } from "./family";
import { familyTexts } from "./family.texts";

interface InviteRowProps {
  invite: Invite;
  /** Only when it was created just now. */
  created: NewInvite | undefined;
  onShare: (created: NewInvite) => void;
  onRevoke: () => void;
}

export function InviteRow({ invite, created, onShare, onRevoke }: InviteRowProps) {
  return (
    <li>
      {created && (
        <strong className="invite-code" data-testid="invite-code">
          {created.code}
        </strong>
      )}
      <span className="support">{familyTexts.until(invite)}</span>
      {!created && <span className="support">{familyTexts.codeIsGone}</span>}
      <div>
        {created && (
          <button type="button" className="text-button" onClick={() => onShare(created)}>
            {familyTexts.share}
          </button>
        )}
        <button type="button" className="text-button" onClick={onRevoke}>
          {familyTexts.revoke}
        </button>
      </div>
    </li>
  );
}
