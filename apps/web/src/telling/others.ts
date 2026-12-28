import { askForMembers } from "../family/family";
import { familyTexts } from "../family/family.texts";
import { answerOf, signedInAccount, supabase } from "../account/supabase";

/** Somebody else in the household who has an account. */
export interface Other {
  readonly id: string;
  readonly name: string;
  /** Has a phone with notices about the list turned on. */
  readonly hears: boolean;
}

/** As the database has it. */
interface Hearer {
  readonly member_id: string;
  readonly hears: boolean;
}

/** With the same names as in Vårt hushåll. undefined when the database did not answer. */
export async function loadOthers(): Promise<readonly Other[] | undefined> {
  const [members, hearers] = await Promise.all([askForMembers(), answerOf<readonly Hearer[] | null>(supabase.rpc("who_hears_of_list"))]);
  if (!members || !hearers) return undefined;
  const isHearing = (id: string) => hearers.some(({ member_id, hears }) => member_id === id && hears);
  const all = members.map((member, index) => ({ ...member, name: familyTexts.member(member, index + 1), hears: isHearing(member.id) }));
  return all.filter(({ accountId }) => accountId !== null && accountId !== signedInAccount()).map(({ id, name, hears }) => ({ id, name, hears }));
}
