import { plateFor, type PlateIngredient, type PlatePlace } from "@veckokassen/domain";
import { type FoodDrawing, foodDrawings } from "./food-drawings";

const placeTransforms: Record<PlatePlace, string> = {
  centre: "translate(50 50)",
  around: "translate(50 50)",
  right: "translate(60 52)",
  left: "translate(34 46)",
  below: "translate(40 66)",
  top: "translate(63 27)",
};

/** Shrinks what would cover its neighbors or reach over the edge. */
function scaleFor(place: PlatePlace, size: FoodDrawing["size"]): string {
  if (place === "below" && size !== "small") return " scale(0.65)";
  return place === "left" && size === "wide" ? " scale(0.65)" : "";
}

/** Decoration: the recipe's name always stands next to it. Fills the width it is given. */
export function Plate({ ingredients }: { ingredients: readonly PlateIngredient[] }) {
  const { palette, parts } = plateFor(ingredients);
  return (
    <svg className="plate" viewBox="0 0 100 100" aria-hidden="true">
      <circle cx="50" cy="50" r="49" style={{ fill: `var(--rim-${palette})` }} />
      <circle cx="50" cy="50" r="38.5" style={{ fill: `var(--well-${palette})` }} />
      {parts.map(({ form, place }) => {
        const { drawing, size } = foodDrawings[form];
        return (
          <g key={`${place} ${form}`} transform={placeTransforms[place] + scaleFor(place, size)}>
            {drawing}
          </g>
        );
      })}
    </svg>
  );
}
