import type { Week } from "../week/use-week";
import { WeekProblem } from "../week/WeekProblem";
import type { Weeks } from "../week/WeekSwitch";
import { BasketBar, type BasketBarProps } from "./BasketBar";
import { WeekOnList } from "./WeekOnList";

/** Also the week that the recipes are for, and what is wrong with it. */
export function MatBasket({ week, thisWeek, nextWeek, children, ...basket }: BasketBarProps & Weeks & { week: Week }) {
  const { problem } = week;
  return (
    <>
      <BasketBar {...basket}>
        {children}
        <WeekOnList week={week} thisWeek={thisWeek} nextWeek={nextWeek} />
      </BasketBar>
      {/* The list says itself when it cannot be reached. */}
      {problem && problem !== "unreachable" && (
        <div className="content unreachable">
          <WeekProblem problem={problem} />
        </div>
      )}
    </>
  );
}
