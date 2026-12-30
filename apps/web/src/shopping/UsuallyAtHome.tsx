import { QuestionCard } from "../components/QuestionCard";
import { atHomeTexts } from "./at-home.texts";
import type { ListRow } from "./list-rows";
import { shoppingTexts } from "./shopping.texts";

interface UsuallyAtHomeProps {
  rows: readonly ListRow[];
  onHaveAll: () => void;
  onNotNow: () => void;
}

/** Asks about all of them at once, so that salt and oil do not have to be swiped away every week. */
export function UsuallyAtHome({ rows, onHaveAll, onNotNow }: UsuallyAtHomeProps) {
  if (rows.length === 0) return null;
  return (
    <QuestionCard label={atHomeTexts.title} question={atHomeTexts.ask(rows)}>
      <button type="button" className="text-button" onClick={onNotNow}>
        {atHomeTexts.notNow}
      </button>
      <button type="button" className="text-button" onClick={onHaveAll}>
        {shoppingTexts.haveIt}
      </button>
    </QuestionCard>
  );
}
