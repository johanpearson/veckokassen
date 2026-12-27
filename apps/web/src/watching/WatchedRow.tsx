import { icons } from "../home/icons";
import { keyOf } from "../stores/store";
import type { ShownWare } from "./shown-wares";
import { watchedTexts } from "./watched.texts";

interface WatchedRowProps {
  ware: ShownWare;
  /** Without a store there is nothing to say about campaigns. */
  hasStores: boolean;
  onPut: () => void;
  onChange: () => void;
}

export function WatchedRow({ ware, hasStores, onPut, onChange }: WatchedRowProps) {
  const { offers, status } = ware;
  return (
    <li>
      <div>
        <h2>{ware.ware}</h2>
        <p className="support">{watchedTexts.brand(ware)}</p>
        {offers.map(({ store, offer }) => (
          <p key={keyOf(store)} className="support">
            {watchedTexts.offer(store, offer)}
          </p>
        ))}
        {hasStores && offers.length === 0 && <p className="support">{watchedTexts.statuses[status]}</p>}
      </div>
      <button type="button" className="text-button" aria-label={watchedTexts.putFor(ware)} onClick={onPut}>
        {watchedTexts.put}
      </button>
      <button type="button" className="more-button" aria-label={watchedTexts.change(ware)} aria-haspopup="dialog" onClick={onChange}>
        <svg viewBox="0 0 24 24" width="24" aria-hidden="true">
          <path d={icons.more} />
        </svg>
      </button>
    </li>
  );
}
