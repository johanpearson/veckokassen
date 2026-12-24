import type { Match } from "./matches";
import { trialTexts } from "./trial.texts";

interface TrialRowProps {
  match: Match;
  isWrong: boolean;
  onToggle: () => void;
}

export function TrialRow({ match: { ware, hits, product }, isWrong, onToggle }: TrialRowProps) {
  if (!product) {
    return (
      <li>
        {ware}
        <span className="unsure">{trialTexts.unsure(hits.length)}</span>
        <span className="support">{hits.slice(0, 3).join(", ")}</span>
      </li>
    );
  }
  return (
    <li className="closed-row">
      <div>
        <span className="support">{ware}</span>
        <strong>{trialTexts.product(product)}</strong>
        <span className="support">{trialTexts.prices(product.prices)}</span>
      </div>
      <button type="button" className="mark" aria-label={`${trialTexts.wrong}: ${ware}`} aria-pressed={isWrong} onClick={onToggle}>
        {trialTexts.wrong}
      </button>
    </li>
  );
}
