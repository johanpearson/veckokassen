import { type StyleWishes as Wishes, wishedStyles } from "@veckokassen/domain";
import { Chip } from "../components/Chip";
import { ChipRow } from "../components/ChipRow";
import { Group } from "../design/Group";
import { planTexts } from "./plan.texts";
import { WishedNutrition } from "./WishedNutrition";

interface StyleWishesProps {
  wishes: Wishes;
  onChange: (change: Partial<Wishes>) => void;
}

/** Recipes of these kinds are suggested first. */
export function StyleWishes({ wishes, onChange }: StyleWishesProps) {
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
      <WishedNutrition wishes={wishes} />
    </Group>
  );
}
