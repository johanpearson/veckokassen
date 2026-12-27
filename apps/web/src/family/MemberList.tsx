import { signedInAccount } from "../account/supabase";
import type { Member } from "./family";
import { familyTexts } from "./family.texts";
import { MemberMenu } from "./MemberMenu";

/** The adults come first, so an adult's place in the list is also their number. */
export function MemberList({ members, onChange }: { members: readonly Member[]; onChange: (text: string) => void }) {
  const me = signedInAccount();
  const isMine = members.some(({ accountId, isOwner }) => isOwner && accountId === me);
  return (
    <ul className="family-list" aria-label={familyTexts.members}>
      {members.map((member, index) => {
        const name = familyTexts.member(member, index + 1);
        return (
          <li key={member.id} className="member">
            <span>
              <strong>{name}</strong>
              <span className="support">{familyTexts.about(member, me)}</span>
            </span>
            {isMine && member.accountId !== null && member.accountId !== me && <MemberMenu member={member} name={name} onDone={onChange} />}
          </li>
        );
      })}
    </ul>
  );
}
