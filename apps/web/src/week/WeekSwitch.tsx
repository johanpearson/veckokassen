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
  return (
    <fieldset className="switch" aria-label={weekTexts.whichWeek}>
      {([[thisWeek, weekTexts.thisWeek], [nextWeek, weekTexts.nextWeek]] as const).map(([name, text]) => (
        <button key={name} type="button" aria-pressed={shown === name} onClick={() => onChange(name)}>
          {text}
        </button>
      ))}
    </fieldset>
  );
}
