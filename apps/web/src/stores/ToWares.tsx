import { Surface } from "../components/Surface";
import { RowContent } from "../design/RowContent";
import type { Store } from "./store";
import { waresUrl } from "./stores-url";
import { storesTexts } from "./stores.texts";
import { useWaresToReview } from "./use-wares-to-review";

interface ToWaresProps {
  /** undefined until they are loaded. */
  stores: readonly Store[] | undefined;
  /** How many changes of the stores that are saved. */
  saves: number;
}

/** The way to the wares, with how many that wait for an answer. As tall without a chosen store, or the stores would move when the first one is ticked. */
export function ToWares({ stores = [], saves }: ToWaresProps) {
  const chosen = stores.filter(({ isChosen }) => isChosen);
  const count = useWaresToReview(chosen, saves);
  if (stores.length === 0) return null;
  return (
    <Surface look="milk" className="rows-card">
      {chosen.length > 0 ? (
        <a className="link-row" href={waresUrl}>
          <RowContent title={storesTexts.toWares} text={storesTexts.toReview(count)} />
        </a>
      ) : (
        <div className="link-row">
          <RowContent title={storesTexts.toWares} text={storesTexts.chooseFirst} isPlain />
        </div>
      )}
    </Surface>
  );
}
