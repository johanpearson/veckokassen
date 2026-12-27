import { useHasStorePrices } from "../account/store-prices";
import { noticesTexts } from "./notices.texts";
import { NoticesSwitch } from "./NoticesSwitch";
import { canShowNotices, hasKey } from "./phone-notices";

export function NoticesRow() {
  // Without the stores' prices there is nothing to tell.
  const hasStorePrices = useHasStorePrices();
  if (!hasKey || !hasStorePrices) return null;
  if (canShowNotices()) return <NoticesSwitch />;
  return (
    <div className="link-row">
      <span>
        <strong>{noticesTexts.title}</strong>
        <span className="support">{noticesTexts.unsupported}</span>
      </span>
    </div>
  );
}
