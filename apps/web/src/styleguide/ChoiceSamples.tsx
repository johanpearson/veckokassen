import { X } from "lucide-react";
import { useState } from "react";
import { Chip } from "../components/Chip";
import { ChipRow } from "../components/ChipRow";
import { WareForm } from "../components/WareForm";
import { Segmented } from "../components/Segmented";
import type { LatestChange } from "../design/latest-change";
import { choiceSampleTexts as texts } from "./component-samples.texts";
import { wareSampleTexts } from "./ware-sample.texts";

export function ChoiceSamples({ onChange }: { onChange: (latest: LatestChange) => void }) {
  const [week, setWeek] = useState<(typeof texts.week)[number]["value"]>("this");
  // Nothing is chosen from the start.
  const [order, setOrder] = useState<(typeof texts.order)[number]["value"] | null>(null);
  const [wishes, setWishes] = useState<readonly string[]>([texts.wish[0]]);
  const [wares, setWares] = useState<readonly string[]>(wareSampleTexts.wares);
  const toggle = (wish: string) => setWishes(wishes.includes(wish) ? wishes.filter((other) => other !== wish) : [...wishes, wish]);
  return (
    <>
      <Segmented label={texts.weeks} options={texts.week} value={week} onChange={setWeek} />
      <Segmented label={texts.sorting} options={texts.order} value={order} onChange={setOrder} />
      <ChipRow label={texts.wishes}>
        {texts.wish.map((wish) => (
          <Chip key={wish} isChosen={wishes.includes(wish)} onPress={() => toggle(wish)}>
            {wish}
          </Chip>
        ))}
      </ChipRow>
      <ChipRow label={texts.places}>
        {texts.place.map((place) => (
          <Chip key={place} onPress={() => onChange({ text: texts.pressed(place) })}>
            {place}
            {place === texts.place[0] && <X size={14} aria-hidden="true" />}
          </Chip>
        ))}
      </ChipRow>
      <WareForm texts={wareSampleTexts} wares={wares} onAdd={() => wareSampleTexts.problem} onRemove={(ware) => setWares(wares.filter((other) => other !== ware))} />
    </>
  );
}
