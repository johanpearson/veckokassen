import type { PlateRecipe } from "@veckokassen/domain";
import { Surface } from "../components/Surface";
import type { LatestChange } from "../design/latest-change";
import { Plate } from "../plates/Plate";
import { cardSampleTexts as texts } from "./component-samples.texts";

interface DaySampleProps {
  day: string | undefined;
  recipe: PlateRecipe | undefined;
  onChange: (latest: LatestChange) => void;
}

export const DaySample = ({ day = "", recipe, onChange }: DaySampleProps) =>
  recipe && (
    <li>
      <Surface look="milk" className="day-sample">
        <Plate {...recipe} />
        <span>
          <strong>{day}</strong>
          <button type="button" onClick={() => onChange({ text: texts.pressed(day) })}>
            {recipe.title}
          </button>
        </span>
      </Surface>
    </li>
  );
