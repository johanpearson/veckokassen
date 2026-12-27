import { kronorText } from "../recipes/price.texts";
import { statisticsTexts } from "./statistics.texts";
import type { WeekCost } from "./week-costs";

/** In pixels. */
const highest = 92;

export function CostBars({ costs }: { costs: readonly WeekCost[] }) {
  // At least 1, since everything can have been free.
  const most = Math.max(1, ...costs.map(({ kronor = 0 }) => kronor));
  return (
    <ul className="week-costs">
      {costs.map(({ week, kronor }) => (
        <li key={week}>
          {kronor === undefined ? <strong className="no-price">{statisticsTexts.noPrice}</strong> : <strong>{kronorText(kronor)}</strong>}
          <i style={{ height: (highest * (kronor ?? 0)) / most }} />
          <span>{statisticsTexts.week(week)}</span>
        </li>
      ))}
    </ul>
  );
}
