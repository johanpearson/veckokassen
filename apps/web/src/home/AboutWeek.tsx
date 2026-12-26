import { RetryButton } from "../account/RetryButton";
import { WeekProblem } from "../week/WeekProblem";
import { homeTexts } from "./home.texts";
import type { HomeWeek } from "./use-home-week";

/** What the person needs to know: that the week is being fetched, is old or did not change. */
export function AboutWeek({ week: { list, dishes, isUnreachable, hasNetwork, problem } }: { week: HomeWeek }) {
  if (!dishes && !isUnreachable) return <p>{homeTexts.loading}</p>;
  return (
    <>
      {isUnreachable && <p role="alert">{list && dishes ? homeTexts.old(list, hasNetwork) : homeTexts.unreachable}</p>}
      {isUnreachable && !dishes && <RetryButton className="text-button" />}
      <WeekProblem problem={problem} />
    </>
  );
}
