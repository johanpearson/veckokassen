import { ExclusionWarnings } from "../exclusions/ExclusionWarnings";
import { useExclusions } from "../exclusions/use-exclusions";
import { nextWeekAfter, weekOf } from "../week/iso-week";

/** Hem is what the person sees first, and maybe the only screen before the food is cooked. */
export const WeekWarnings = ({ today }: { today: Date }) => <ExclusionWarnings {...useExclusions()} thisWeek={weekOf(today)} nextWeek={nextWeekAfter(today)} />;
