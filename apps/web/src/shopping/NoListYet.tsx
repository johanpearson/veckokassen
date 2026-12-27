import { RetryButton } from "../account/RetryButton";
import { shoppingTexts } from "./shopping.texts";

export function NoListYet({ isUnreachable }: { isUnreachable: boolean }) {
  if (!isUnreachable) return <p>{shoppingTexts.loading}</p>;
  return (
    <>
      <p role="alert">{shoppingTexts.unreachable}</p>
      <RetryButton className="text-button" />
    </>
  );
}
