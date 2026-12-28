import { useRef, useState } from "react";
import { oneAtATime } from "../account/in-turn";
import type { HouseholdInApp } from "./households";
import { householdsTexts } from "./households.texts";
import { saveStorePrices } from "./save-store-prices";

interface HouseholdRowProps {
  household: HouseholdInApp;
  reload: () => Promise<void>;
}

export function HouseholdRow({ household, reload }: HouseholdRowProps) {
  /** The latest press, shown while it is saved. */
  const [chosen, setChosen] = useState<boolean>();
  const [isFailed, setIsFailed] = useState(false);
  const [inTurn] = useState(oneAtATime);
  const presses = useRef(0);
  const hasStorePrices = chosen ?? household.hasStorePrices;
  /** Fetched again, or an earlier choice that was saved would not show if a later one fails. */
  const save = async (next: boolean) => {
    const isSaved = await saveStorePrices({ ...household, hasStorePrices: next });
    if (isSaved) await reload();
    return isSaved;
  };
  const change = async () => {
    const press = ++presses.current;
    setChosen(!hasStorePrices);
    const isSaved = await inTurn(() => save(!hasStorePrices));
    // A later press decides what is shown.
    if (press !== presses.current) return;
    setIsFailed(!isSaved);
    setChosen(undefined);
  };
  return (
    <li>
      <div className="member">
        <span>
          <strong>{household.name}</strong>
          <span className="support">{householdsTexts.people(household)}</span>
          <span className="support">{householdsTexts.prices(hasStorePrices)}</span>
        </span>
        <button type="button" className="toggle" role="switch" aria-checked={hasStorePrices} aria-label={householdsTexts.pricesFor(household)} onClick={() => void change()} />
      </div>
      {isFailed && <p role="alert">{householdsTexts.notSaved}</p>}
    </li>
  );
}
