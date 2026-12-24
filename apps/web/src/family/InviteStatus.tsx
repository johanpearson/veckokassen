import { familyTexts } from "./family.texts";
import type { Outcome } from "./use-invites";

const statuses: Partial<Record<Outcome, string>> = familyTexts.statuses;
const problems: Partial<Record<Outcome, string>> = familyTexts.problems;

export function InviteStatus({ outcome }: { outcome: Outcome | undefined }) {
  return (
    <>
      <output>{outcome && statuses[outcome]}</output>
      {outcome && problems[outcome] && <p role="alert">{problems[outcome]}</p>}
    </>
  );
}
