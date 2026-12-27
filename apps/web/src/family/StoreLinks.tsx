import { useHasStorePrices } from "../account/store-prices";
import { RowContent } from "../design/RowContent";
import { storesTexts } from "../stores/stores.texts";
import { storesUrl } from "../stores/stores-url";
import { watchedTexts } from "../watching/watched.texts";
import { watchedUrl } from "../watching/watched-url";
import { familyTexts } from "./family.texts";

/** What needs the stores' prices, or that the household does not have them. */
export function StoreLinks() {
  if (!useHasStorePrices()) {
    return (
      <div className="link-row">
        <span>
          <strong>{storesTexts.estimated}</strong>
          <span className="support">{storesTexts.aboutEstimated}</span>
        </span>
      </div>
    );
  }
  return (
    <>
      <a className="link-row" href={watchedUrl}>
        <RowContent title={watchedTexts.title} text={watchedTexts.about} />
      </a>
      <a className="link-row" href={storesUrl}>
        <RowContent title={familyTexts.stores} />
      </a>
    </>
  );
}
