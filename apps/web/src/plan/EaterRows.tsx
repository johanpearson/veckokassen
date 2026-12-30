import type { ChildAge, Eaters } from "@veckokassen/domain";
import { Stepper } from "../design/Stepper";
import { ChildAges } from "./ChildAges";
import { planTexts } from "./plan.texts";

interface EaterRowsProps {
  eaters: Eaters;
  onChange: (change: Partial<Eaters>) => void;
}

/** The last child goes first. */
const withCount = (children: readonly ChildAge[], count: number): readonly ChildAge[] => (count > children.length ? [...children, "child_1_3"] : children.slice(0, count));

/** Who eats, as rows on a card. */
export function EaterRows({ eaters: { adults, children }, onChange }: EaterRowsProps) {
  return (
    <>
      <Stepper label={planTexts.adults} value={adults} min={1} max={12} onChange={(count) => onChange({ adults: count })} />
      <Stepper label={planTexts.children} value={children.length} min={0} max={12} onChange={(count) => onChange({ children: withCount(children, count) })} />
      <ChildAges ages={children} onChange={(ages) => onChange({ children: ages })} />
    </>
  );
}
