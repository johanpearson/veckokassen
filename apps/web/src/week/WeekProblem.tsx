import { RetryButton } from "../account/RetryButton";
import type { Week } from "./use-week";
import { weekTexts } from "./week.texts";

export function WeekProblem({ problem }: Pick<Week, "problem">) {
  return (
    <>
      {problem && <p role="alert">{weekTexts.problems[problem]}</p>}
      {problem === "unreachable" && <RetryButton className="text-button" />}
    </>
  );
}
