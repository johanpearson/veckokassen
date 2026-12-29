import { kronorText } from "../recipes/price.texts";
import { Bars } from "./Bars";
import { statisticsTexts } from "./statistics.texts";
import type { WeekCost } from "./week-costs";

export function CostBars({ costs }: { costs: readonly WeekCost[] }) {
  // At least 1, since everything can have been free.
  const most = Math.max(1, ...costs.map(({ kronor = 0 }) => kronor));
  const current = costs.at(-1)?.week;
  const bars = costs.map(({ week, kronor }) => ({
    name: statisticsTexts.week(week) + (week === current ? statisticsTexts.now : ""),
    value: kronor === undefined ? statisticsTexts.noPrice : kronorText(kronor),
    percent: (100 * (kronor ?? 0)) / most,
    color: week === current ? "var(--color-pine)" : "var(--color-control)",
  }));
  return <Bars bars={bars} />;
}
