import { RetryButton } from "../account/RetryButton";
import { shoppingTexts } from "./shopping.texts";

export function NoListYet({ isUnreachable }: { isUnreachable: boolean }) {
  if (!isUnreachable) return <p className="content">{shoppingTexts.loading}</p>;
  return (
    <div className="content">
      <p role="alert">{shoppingTexts.unreachable}</p>
      <RetryButton className="text-button" />
    </div>
  );
}
