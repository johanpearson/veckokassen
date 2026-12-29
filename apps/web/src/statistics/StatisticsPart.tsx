import { type ReactNode, useId } from "react";
import "../components/BentoCard.css";
import "../components/Surface.css";
import { statisticsTexts } from "./statistics.texts";
import type { Statistics } from "./use-statistics";

interface StatisticsPartProps<T> {
  title: string;
  /** As wide as two others. */
  isWide?: boolean;
  statistics: Statistics<T>;
  children: (loaded: T) => ReactNode;
}

/** Looks like a BentoCard, but is a part of the screen with a heading that can be found. */
export function StatisticsPart<T extends object>({ title, isWide = false, statistics, children }: StatisticsPartProps<T>) {
  const id = useId();
  return (
    <section className={isWide ? "surface-milk bento-card bento-card-wide" : "surface-milk bento-card"} aria-labelledby={id}>
      <h2 id={id}>{title}</h2>
      {typeof statistics === "object" ? children(statistics) : <p className="support">{statisticsTexts[statistics]}</p>}
    </section>
  );
}
