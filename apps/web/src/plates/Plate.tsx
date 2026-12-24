import { plateFor, type PlatePart, type PlatePlace, type PlateRecipe } from "@veckokassen/domain";
import { baseDrawings } from "./base-drawings";
import { drawingFor, type FoodDrawing } from "./food-drawings";
import { foodPieces } from "./food-pieces";
import { spotsFor } from "./spots-for";

const middle = "translate(50 50)";
const placeTransforms: Partial<Record<PlatePlace, string>> = {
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
export function Plate(recipe: PlateRecipe) {
  const { palette, sauce, base, parts } = plateFor(recipe);
  return (
    <svg className="plate" viewBox="0 0 100 100" aria-hidden="true">
      <circle cx="50" cy="50" r="49" style={{ fill: `var(--rim-${palette})` }} />
      <circle cx="50" cy="50" r="38.5" style={{ fill: sauce ? `var(--sauce-${sauce})` : `var(--well-${palette})` }} />
      {base && <g transform={middle}>{baseDrawings[base]}</g>}
      {parts.map((part) => (
        <Part key={`${part.place} ${part.form}`} part={part} parts={parts} />
      ))}
    </svg>
  );
}

function Part({ part, parts }: { part: PlatePart; parts: readonly PlatePart[] }) {
  const { form, place } = part;
  const { drawing, size } = drawingFor(form);
  const spots = spotsFor(part, parts);
  if (spots.length === 0) return <g transform={(placeTransforms[place] ?? middle) + scaleFor(place, size)}>{drawing}</g>;
  const piece = foodPieces[form] ?? <g transform="scale(0.4)">{drawing}</g>;
  return (
    <g transform={middle}>
      {spots.map(([x, y, turn = 0]) => (
        <g key={`${x} ${y}`} transform={`translate(${x} ${y}) rotate(${turn})`}>
          {piece}
        </g>
      ))}
    </g>
  );
}
