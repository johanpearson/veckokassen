import { useHasStorePrices } from "../account/store-prices";
import { noticesTexts } from "./notices.texts";
import { NoticesSwitches } from "./NoticesSwitches";
import { canShowNotices, hasKey } from "./phone-notices";

export function NoticesRows() {
  const hasStorePrices = useHasStorePrices();
  if (!hasKey) return null;
  // Without the stores' prices there are no offers to tell about.
  if (canShowNotices()) return <NoticesSwitches kinds={hasStorePrices ? ["offers", "list"] : ["list"]} />;
  return (
    <div className="link-row">
      <span>
        <strong>{noticesTexts.title}</strong>
        <span className="support">{noticesTexts.unsupported}</span>
      </span>
    </div>
  );
}
