import { budgetTexts } from "./budget.texts";
import { SwapButton } from "./SwapButton";
import type { Swapping } from "./swap-in";
import type { WeekBudget } from "./week-budget";

export function CheaperSwaps({ swaps, swapping }: Pick<WeekBudget, "swaps"> & { swapping: Swapping }) {
  if (swaps.length === 0) return <p>{budgetTexts.noSwaps}</p>;
  return (
    <>
      <h3>{budgetTexts.swaps}</h3>
      <ul>
        {swaps.map((swap) => (
          <li key={swap.from.id}>
            <div>
              {budgetTexts.swap(swap)} <span className="support">{budgetTexts.lowers(swap)}</span>
            </div>
            <SwapButton recipe={swap.from} to={swap.to} isInWeek swapping={swapping} />
          </li>
        ))}
      </ul>
    </>
  );
}
