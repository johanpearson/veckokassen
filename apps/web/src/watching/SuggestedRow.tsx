import type { OftenBought } from "@veckokassen/domain";
import "./WatchedRow.css";
import { watchedTexts } from "./watched.texts";

interface SuggestedRowProps {
  ware: OftenBought;
  onWatch: () => void;
  onDecline: () => void;
}

export const SuggestedRow = ({ ware, onWatch, onDecline }: SuggestedRowProps) => (
  <li>
    <div>
      <h3>{ware.ware}</h3>
      <p className="support">{watchedTexts.bought(ware)}</p>
    </div>
    <button type="button" className="text-button" aria-label={watchedTexts.declineFor(ware)} onClick={onDecline}>
      {watchedTexts.decline}
    </button>
    <button type="button" className="text-button" aria-label={watchedTexts.watchFor(ware)} onClick={onWatch}>
      {watchedTexts.watch}
    </button>
  </li>
);
