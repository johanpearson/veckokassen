import { useState } from "react";
import { createInvite, type NewInvite } from "./create-invite";
import type { Invite } from "./family";
import type { familyTexts } from "./family.texts";
import { revokeInvite } from "./revoke-invite";
import { shareInvite } from "./share-invite";

export type Outcome = keyof typeof familyTexts.statuses | keyof typeof familyTexts.problems;

export interface InviteList {
  readonly invites: readonly Invite[];
  readonly setInvites: (invites: readonly Invite[]) => void;
  /** Asks the database for the household again. */
  readonly reload: () => Promise<void>;
}

/** Creates, shares and revokes invites. */
export function useInvites({ invites, setInvites, reload }: InviteList) {
  const [outcome, setOutcome] = useState<Outcome>();
  const [created, setCreated] = useState<readonly NewInvite[]>([]);

  const run = async (work: () => Promise<Outcome>) => {
    // Not disabled, because the button would lose its focus.
    if (outcome === "busy") return;
    setOutcome("busy");
    setOutcome(await work());
  };
  const create = () =>
    run(async () => {
      const invite = await createInvite();
      if (!invite) return "notCreated";
      setCreated((others) => [...others, invite]);
      // Not loaded again, because the code would be lost if that failed.
      setInvites([invite, ...invites]);
      return "created";
    });
  const share = ({ code }: NewInvite) => run(() => shareInvite(code));
  const revoke = (invite: Invite) =>
    run(async () => {
      const answer = await revokeInvite(invite);
      if (answer === "revoked") setInvites(invites.filter(({ id }) => id !== invite.id));
      if (answer === "alreadyUsed") await reload();
      return answer;
    });
  return { outcome, created, create, share, revoke };
}
