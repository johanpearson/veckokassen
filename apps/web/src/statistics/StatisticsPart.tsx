import { type ReactNode, useId } from "react";
import { statisticsTexts } from "./statistics.texts";
import type { Statistics } from "./use-statistics";

interface StatisticsPartProps<T> {
  title: string;
  statistics: Statistics<T>;
  children: (loaded: T) => ReactNode;
}

export function StatisticsPart<T extends object>({ title, statistics, children }: StatisticsPartProps<T>) {
  const id = useId();
  return (
    <section className="statistics" aria-labelledby={id}>
      <h2 id={id}>{title}</h2>
      {typeof statistics === "object" ? children(statistics) : <p className="support">{statisticsTexts[statistics]}</p>}
    </section>
  );
}
