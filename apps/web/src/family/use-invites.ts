import { useState } from "react";
import { createInvite, type NewInvite } from "./create-invite";
import type { Invite } from "./family";
import type { familyTexts } from "./family.texts";
import { revokeInvite } from "./revoke-invite";
import { shareInvite } from "./share-invite";

export type Outcome = keyof typeof familyTexts.statuses | keyof typeof familyTexts.problems;

/** Creates, shares and revokes invites. */
export function useInvites(reload: () => Promise<void>) {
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
      await reload();
      return "created";
    });
  const share = ({ code }: NewInvite) => run(() => shareInvite(code));
  const revoke = (invite: Invite) =>
    run(async () => {
      if (!(await revokeInvite(invite))) return "notRevoked";
      await reload();
      return "revoked";
    });
  return { outcome, created, create, share, revoke };
}
