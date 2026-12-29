import { Check, EllipsisVertical, Plus } from "lucide-react";
import { Badge } from "../components/Badge";
import { keyOf } from "../stores/store";
import type { ShownWare } from "./shown-wares";
import type { OnList } from "./use-on-list";
import { watchedTexts } from "./watched.texts";
import "./WatchedRow.css";

interface WatchedRowProps extends OnList {
  ware: ShownWare;
  /** Without a store there is nothing to say about campaigns. */
  hasStores: boolean;
  onPut: () => void;
  onChange: () => void;
}

export function WatchedRow({ ware, hasStores, isOnList, canPut, onPut, onChange }: WatchedRowProps) {
  const { offers, status } = ware;
  const about = [watchedTexts.brand(ware), hasStores && offers.length === 0 && watchedTexts.statuses[status]];
  const Icon = isOnList ? Check : Plus;
  return (
    <li>
      <div>
        <h2>{ware.ware}</h2>
        <p className="support">{about.filter(Boolean).join(". ")}</p>
        {offers.map(({ store, offer }) => (
          <Badge key={keyOf(store)} tone="terracotta">
            {watchedTexts.offer(store, offer)}
          </Badge>
        ))}
        {isOnList && <Badge tone="mist">{watchedTexts.isOnList}</Badge>}
      </div>
      {/* Not disabled, because the button would lose its focus. */}
      <button type="button" className="put-button" aria-label={watchedTexts.putFor(ware)} aria-disabled={!canPut} onClick={() => canPut && onPut()}>
        <Icon size={22} aria-hidden="true" />
      </button>
      <button type="button" className="more-button" aria-label={watchedTexts.change(ware)} aria-haspopup="dialog" onClick={onChange}>
        <EllipsisVertical size={20} aria-hidden="true" />
      </button>
    </li>
  );
}
