/** A food color from tokens.css. */
export const color = (name: string) => `var(--food-${name})`;

export type Spot = readonly [x: number, y: number, turn?: number, fill?: string];
const spotTransform = ([x, y, turn = 0]: Spot) => `translate(${x} ${y}) rotate(${turn})`;

interface PieceProps {
  at: readonly Spot[];
  size: readonly [width: number, height: number];
  /** Used for the spots that have no color of their own. */
  fill: string;
  edge?: { color: string; width: number };
}

/** One oval per spot. */
export const Ovals = ({ at, size: [width, height], fill, edge }: PieceProps) =>
  at.map((spot) => (
    <ellipse
      key={String(spot)}
      rx={width / 2}
      ry={height / 2}
      transform={spotTransform(spot)}
      style={{ fill: color(spot[3] ?? fill), stroke: edge && color(edge.color), strokeWidth: edge?.width }}
    />
  ));

/** One rounded block per spot. */
export const Blocks = ({ at, size: [width, height], corner, fill, edge }: PieceProps & { corner: number }) =>
  at.map((spot) => (
    <rect
      key={String(spot)}
      x={-width / 2}
      y={-height / 2}
      width={width}
      height={height}
      rx={corner}
      transform={spotTransform(spot)}
      style={{ fill: color(spot[3] ?? fill), stroke: edge && color(edge.color), strokeWidth: edge?.width }}
    />
  ));

/** The same stroke once per spot. */
export const Strokes = ({ d, at = [[0, 0]], stroke, width }: { d: string; at?: readonly Spot[]; stroke: string; width: number }) =>
  at.map((spot) => (
    <path
      key={String(spot)}
      d={d}
      transform={spotTransform(spot)}
      style={{ fill: "none", stroke: color(stroke), strokeWidth: width, strokeLinecap: "round", strokeLinejoin: "round" }}
    />
  ));

export const Leaves = ({ at }: { at: readonly Spot[] }) =>
  at.map((spot) => (
    <path key={String(spot)} d="M0 -7Q6 -1 0 7Q-6 -1 0 -7z" transform={spotTransform(spot)} style={{ fill: color(spot[3] ?? "leaf") }} />
  ));
