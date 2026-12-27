import { CommonDishes } from "./CommonDishes";
import { loadEaten } from "./eaten-dishes";
import { Shares } from "./Shares";
import { statisticsTexts } from "./statistics.texts";
import { StatisticsPart } from "./StatisticsPart";
import { useStatistics } from "./use-statistics";

export function Eaten() {
  const eaten = useStatistics(loadEaten);
  return (
    <>
      <StatisticsPart title={statisticsTexts.eaten} statistics={eaten}>
        {({ shares, unsure }) => (
          <>
            {shares.length > 0 && <Shares shares={shares} />}
            {shares.length === 0 && unsure === 0 && <p className="support">{statisticsTexts.nothingEaten}</p>}
            {unsure > 0 && <p className="support">{statisticsTexts.unsure(unsure)}</p>}
          </>
        )}
      </StatisticsPart>
      <StatisticsPart title={statisticsTexts.common} statistics={eaten}>
        {({ common }) => (common.length === 0 ? <p className="support">{statisticsTexts.noCommon}</p> : <CommonDishes common={common} />)}
      </StatisticsPart>
    </>
  );
}
