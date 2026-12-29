import type { FoodShares } from "@veckokassen/domain";
import { Bars } from "./Bars";
import { CommonDishes } from "./CommonDishes";
import { loadEaten } from "./eaten-dishes";
import { statisticsTexts } from "./statistics.texts";
import { StatisticsPart } from "./StatisticsPart";
import { useStatistics } from "./use-statistics";

const barOf = ({ group, percent }: FoodShares["shares"][number]) => ({ name: statisticsTexts.groups[group], value: `${percent} %`, percent, color: `var(--group-${group})` });

export function Eaten() {
  const eaten = useStatistics(loadEaten);
  return (
    <>
      <StatisticsPart title={statisticsTexts.eaten} statistics={eaten}>
        {({ shares, unsure }) => (
          <>
            {shares.length > 0 && <Bars bars={shares.map(barOf)} />}
            {shares.length === 0 && unsure === 0 && <p className="support">{statisticsTexts.nothingEaten}</p>}
            {unsure > 0 && <p className="support">{statisticsTexts.unsure(unsure)}</p>}
          </>
        )}
      </StatisticsPart>
      <StatisticsPart title={statisticsTexts.common} isWide statistics={eaten}>
        {({ common }) => (common.length === 0 ? <p className="support">{statisticsTexts.noCommon}</p> : <CommonDishes common={common} />)}
      </StatisticsPart>
    </>
  );
}
