import { Segmented } from "../components/Segmented";
import { weekTexts } from "./week.texts";

export interface Weeks {
  readonly thisWeek: string;
  readonly nextWeek: string;
}

interface WeekSwitchProps extends Weeks {
  shown: string;
  onChange: (week: string) => void;
}

export function WeekSwitch({ shown, thisWeek, nextWeek, onChange }: WeekSwitchProps) {
  const options = [
    { value: thisWeek, text: weekTexts.thisWeek },
    { value: nextWeek, text: weekTexts.nextWeek },
  ];
  return <Segmented label={weekTexts.whichWeek} options={options} value={shown} onChange={onChange} />;
}
