import { signedInAccount } from "../account/supabase";
import type { Member } from "./family";
import { familyTexts } from "./family.texts";

/** The adults come first, so an adult's place in the list is also their number. */
export function MemberList({ members }: { members: readonly Member[] }) {
  const me = signedInAccount();
  return (
    <ul className="family-list" aria-label={familyTexts.members}>
      {members.map((member, index) => (
        <li key={member.id}>
          <strong>{familyTexts.member(member, index + 1)}</strong>
          <span className="support">{familyTexts.about(member, me)}</span>
        </li>
      ))}
    </ul>
  );
}
