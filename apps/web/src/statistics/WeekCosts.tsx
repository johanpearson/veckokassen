import { CostBars } from "./CostBars";
import { loadWeekCosts } from "./load-week-costs";
import { statisticsTexts } from "./statistics.texts";
import { StatisticsPart } from "./StatisticsPart";
import { useStatistics } from "./use-statistics";

export const WeekCosts = () => (
  <StatisticsPart title={statisticsTexts.costs} statistics={useStatistics(loadWeekCosts)}>
    {(costs) =>
      costs.length === 0 ? (
        <p className="support">{statisticsTexts.noCosts}</p>
      ) : (
        <>
          <p className="support">{statisticsTexts.aboutCosts}</p>
          <CostBars costs={costs} />
        </>
      )
    }
  </StatisticsPart>
);
