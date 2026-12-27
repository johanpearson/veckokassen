import { answerOf, supabase } from "../account/supabase";
import type { Member } from "./family";

const functions = { makeOwner: "make_owner", removeMember: "remove_member" } as const;
export type MemberChange = keyof typeof functions;

/** Only for the owner. false when the database refused, or did not answer in time. */
export const changeMember = async (change: MemberChange, { id }: Member) => (await answerOf<unknown>(supabase.rpc(functions[change], { member: id }))) === true;
