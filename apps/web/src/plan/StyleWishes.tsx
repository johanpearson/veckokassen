import { type StyleWishes as Wishes, wishedStyles } from "@veckokassen/domain";
import { Chip } from "../components/Chip";
import { ChipRow } from "../components/ChipRow";
import { Group } from "../design/Group";
import { hasSlowWeekend } from "../week/slow-weekend";
import { planTexts } from "./plan.texts";
import { WishedNutrition } from "./WishedNutrition";

interface StyleWishesProps {
  wishes: Wishes;
  /** false when the week has no dinner on Saturday or Sunday. undefined for the usual choices, which are for any week. */
  hasWeekend: boolean | undefined;
  onChange: (change: Partial<Wishes>) => void;
}

/** Recipes of these kinds are suggested first. */
export function StyleWishes({ wishes, hasWeekend, onChange }: StyleWishesProps) {
  return (
    <Group title={planTexts.gladly} look="form-card">
      <div className="small-chips">
        <ChipRow label={planTexts.gladly}>
          {wishedStyles.map((style) => (
            <Chip key={style} isChosen={wishes[style]} onPress={() => onChange({ [style]: !wishes[style] })}>
              {planTexts.styles[style]}
            </Chip>
          ))}
        </ChipRow>
      </div>
      {hasWeekend === false && hasSlowWeekend(wishes) && <p className="support">{planTexts.noSlowWeekend}</p>}
      <WishedNutrition wishes={wishes} />
    </Group>
  );
}
