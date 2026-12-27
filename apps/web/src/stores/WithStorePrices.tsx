import type { ReactNode } from "react";
import { useStorePrices } from "../account/store-prices";
import { PlainPage } from "../design/PlainPage";
import { familyUrl } from "../family/family-url";
import { Tabs } from "../navigation/Tabs";
import { storesTexts } from "./stores.texts";

/** A screen that only works with the stores' prices. Whoever has an old link gets to know why it is not there. */
export function WithStorePrices({ children }: { children: ReactNode }) {
  if (useStorePrices()) return children;
  return (
    <PlainPage title={storesTexts.estimated} back={{ href: familyUrl, name: storesTexts.family }} tabs={<Tabs shown="family" />}>
      <p>{storesTexts.aboutEstimated}</p>
    </PlainPage>
  );
}
