import { estimatedWares } from "@veckokassen/domain";
import { RetryButton } from "../account/RetryButton";
import { PlainPage } from "../design/PlainPage";
import { Tabs } from "../navigation/Tabs";
import { Attribution } from "./Attribution";
import { searchesOfPriceList } from "./searches-of-price-list";
import { SearchWares } from "./SearchWares";
import { storesUrl } from "./stores-url";
import { useWares } from "./use-wares";
import { WareList } from "./WareList";
import { waresTexts } from "./wares.texts";

export function WaresScreen() {
  const { stores, wares, isUnreachable, load, save } = useWares();
  return (
    <PlainPage title={waresTexts.title} back={{ href: storesUrl, name: waresTexts.back }} tabs={<Tabs shown="family" />}>
      <p>{waresTexts.intro}</p>
      {isUnreachable && (
        <>
          <p role="alert">{waresTexts.unreachable}</p>
          <RetryButton className="text-button" />
        </>
      )}
      {!stores && !isUnreachable && <p>{waresTexts.loading}</p>}
      {stores?.length === 0 && <p>{waresTexts.noStores}</p>}
      {stores && stores.length > 0 && (
        <>
          <SearchWares done={searchesOfPriceList(wares)} all={stores.length * estimatedWares.length} onFound={load} />
          <WareList wares={wares} onSave={save} />
          <Attribution />
        </>
      )}
    </PlainPage>
  );
}
