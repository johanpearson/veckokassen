import { useState } from "react";
import type { HouseholdInApp } from "./households";
import { householdsTexts } from "./households.texts";
import { saveStorePrices } from "./save-store-prices";

interface HouseholdRowProps {
  household: HouseholdInApp;
  reload: () => Promise<void>;
}

export function HouseholdRow({ household, reload }: HouseholdRowProps) {
  /** Shown while it is saved. */
  const [chosen, setChosen] = useState<boolean>();
  const [isFailed, setIsFailed] = useState(false);
  const hasStorePrices = chosen ?? household.hasStorePrices;
  const change = async () => {
    if (chosen !== undefined) return;
    setChosen(!hasStorePrices);
    const isSaved = await saveStorePrices({ ...household, hasStorePrices: !hasStorePrices });
    if (isSaved) await reload();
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
