import { RetryButton } from "../account/RetryButton";
import { householdsTexts } from "./households.texts";

interface HouseholdsStatusProps {
  status: "loading" | "loaded" | "notYours" | "unreachable";
  isLoaded: boolean;
}

export function HouseholdsStatus({ status, isLoaded }: HouseholdsStatusProps) {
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
