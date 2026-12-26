import { Plate } from "../plates/Plate";
import { plateOf } from "../recipes/plate-of";
import type { SavedRecipe } from "../recipes/saved-recipes";

interface DayRowProps {
  /** "Tor" */
  name?: string;
  dish?: SavedRecipe | undefined;
  title: string;
  text: string;
  icon?: string;
}

/** What a row with a dish or a day has in it. */
export const DayRow = ({ name, dish, title, text, icon }: DayRowProps) => (
  <>
    {name && <span className="day">{name} </span>}
    <span className="day-plate">{dish && <Plate {...plateOf(dish)} />}</span>
    <span>
      <strong>{title} </strong>
      <span className="support">{text}</span>
    </span>
    {icon && (
      <svg viewBox="0 0 24 24" width="24" aria-hidden="true">
        <path d={icon} />
      </svg>
    )}
  </>
);
