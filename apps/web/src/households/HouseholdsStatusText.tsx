import { RetryButton } from "../account/RetryButton";
import { householdsTexts } from "./households.texts";
import type { HouseholdsStatus } from "./use-households";

interface HouseholdsStatusTextProps {
  status: HouseholdsStatus;
  isLoaded: boolean;
}

export function HouseholdsStatusText({ status, isLoaded }: HouseholdsStatusTextProps) {
  if (status === "loaded") return null;
  if (status === "loading") return <p>{householdsTexts.loading}</p>;
  return (
    <>
      <p role="alert">{householdsTexts[status]}</p>
      {/* Loads the app again, and a code that is shown would be lost. */}
      {status === "unreachable" && !isLoaded && <RetryButton className="text-button" />}
    </>
  );
}
