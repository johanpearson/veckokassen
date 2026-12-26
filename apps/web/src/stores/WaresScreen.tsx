import { estimatedWares } from "@veckokassen/domain";
import { RetryButton } from "../account/RetryButton";
import { Page } from "../design/Page";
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
    <Page title={waresTexts.title} intro={waresTexts.intro} link={<a href={storesUrl}>{waresTexts.back}</a>} tabs={<Tabs shown="family" />}>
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
    </Page>
  );
}
