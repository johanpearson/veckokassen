import { useState } from "react";
import { signedInAccount } from "../account/supabase";
import { askForMembers, type Member } from "../family/family";

/** The person's own in the household. */
export type Place = "loading" | "unreachable" | "owner" | "member" | "alone";

/** Only those with an account count, since nobody else can open the household. */
function placeAmong(members: readonly Member[]): Place {
  const me = signedInAccount();
  const withAccount = members.filter(({ accountId }) => accountId !== null);
  if (withAccount.length === 1) return "alone";
  return withAccount.some(({ accountId, isOwner }) => isOwner && accountId === me) ? "owner" : "member";
}

/** Asked for when it is needed, since others can have joined or left. */
export function usePlace() {
  const [place, setPlace] = useState<Place>("loading");
  const load = async () => {
    setPlace("loading");
    const members = await askForMembers();
    setPlace(members ? placeAmong(members) : "unreachable");
  };
  return { place, load };
}
