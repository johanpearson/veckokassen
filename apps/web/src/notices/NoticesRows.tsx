import { useHasStorePrices } from "../account/store-prices";
import { Group } from "../design/Group";
import { noticesTexts } from "./notices.texts";
import { NoticesSwitches } from "./NoticesSwitches";
import { canShowNotices, hasKey } from "./phone-notices";

export function NoticesRows() {
  const hasStorePrices = useHasStorePrices();
  if (!hasKey) return null;
  // Without the stores' prices there are no offers to tell about.
  return canShowNotices() ? (
    <Group title={noticesTexts.title} look="rows-card">
      <NoticesSwitches kinds={hasStorePrices ? ["offers", "list"] : ["list"]} />
    </Group>
  ) : (
    <Group title={noticesTexts.title} look="form-card">
      <p>{noticesTexts.unsupported}</p>
    </Group>
  );
}
