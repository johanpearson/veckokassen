import { RetryButton } from "../account/RetryButton";
import { familyTexts } from "./family.texts";

interface FamilyStatusProps {
  isLoaded: boolean;
  isUnreachable: boolean;
}

export function FamilyStatus({ isLoaded, isUnreachable }: FamilyStatusProps) {
  if (!isUnreachable) return !isLoaded && <p>{familyTexts.loading}</p>;
  return (
    <>
      <p role="alert">{familyTexts.unreachable}</p>
      {/* Loads the app again, and a code that is shown would be lost. */}
      {!isLoaded && <RetryButton className="text-button" />}
    </>
  );
}
