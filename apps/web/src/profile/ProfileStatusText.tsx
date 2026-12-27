import { RetryButton } from "../account/RetryButton";
import { profileTexts } from "./profile.texts";
import type { ProfileStatus } from "./use-profile";

const statuses: Partial<Record<ProfileStatus, string>> = profileTexts.statuses;
const problems: Partial<Record<ProfileStatus, string>> = profileTexts.problems;

export function ProfileStatusText({ status }: { status: ProfileStatus | undefined }) {
  return (
    <>
      <output>{status && statuses[status]}</output>
      {status && problems[status] && <p role="alert">{problems[status]}</p>}
      {status === "unreachable" && <RetryButton className="text-button" />}
    </>
  );
}
