import type { PlateForm } from "@veckokassen/domain";
import type { ReactNode } from "react";
import { foodPieces } from "./food-pieces";
import { Blocks, color, Leaves, Ovals, type Spot, Strokes } from "./shapes";

export interface FoodDrawing {
  /** Drawn around 0,0 in the plate's 100 x 100 units. */
  drawing: ReactNode;
  /** A small one fits in any place. A wide one spreads over the whole plate. */
  size?: "small" | "wide";
}

const sticks: readonly Spot[] = [[-3, -8, 15], [1, 0, -20], [-3, 8, 30]];
const meatballs: readonly Spot[] = [[1, -12], [9, -1], [-3, 1], [4, 12], [-10, 13]];

/** Shapes and measures of those that are in the design come from docs/design/source/Plate.dc.html. */
const drawings: Partial<Record<PlateForm, FoodDrawing>> = {
  salmon: {
    drawing: (
      <>
        <Blocks at={[[0, 2, 24]]} size={[21, 42]} corner={7} fill="salmon" />
        <Strokes d="M-8 -13Q0 -8 8 -13M-8 -5Q0 0 8 -5M-8 3Q0 8 8 3M-8 11Q0 16 8 11" at={[[0, 2, 24]]} stroke="salmon-line" width={1.8} />
      </>
    ),
  },
  cod: {
    drawing: (
      <>
        <Blocks at={[[-3, -6, -18]]} size={[38, 20]} corner={8} fill="cod" />
        <Strokes d="M-11 -8Q-7 0 -11 8M-3 -9Q1 0 -3 9M5 -9Q9 0 5 9" at={[[-3, -6, -18]]} stroke="cod-line" width={1.6} />
      </>
    ),
  },
  chicken: {
    drawing: (
      <Blocks
        at={[[2, -14, 20], [8, 2, -25, "chicken-dark"], [-4, 13, 12], [-5, -2, 50, "chicken-dark"]]}
        size={[14, 11]}
        corner={4}
        fill="chicken"
      />
    ),
  },
  beef: {
    drawing: <Blocks at={[[-10, -5], [6, -8, 25], [2, 14, 50], [13, 4, 75], [-13, 17, 10], [3, -17, 35]]} size={[8, 7]} corner={2} fill="beef" />,
  },
  pork: {
    drawing: <Ovals at={[[-8, -14], [0, -3], [5, 10]]} size={[22, 22]} fill="pork" edge={{ color: "pork-crust", width: 2.6 }} />,
  },
  meatballs: {
    drawing: (
      <>
        <Ovals at={meatballs} size={[14, 14]} fill="meatball" />
        <Ovals at={meatballs.map(([x, y]) => [x - 2, y - 2] as const)} size={[4, 4]} fill="meatball-light" />
      </>
    ),
  },
  halloumi: {
    drawing: <Blocks at={[[-2, -9, 20], [0, 6, 8]]} size={[26, 12]} corner={3} fill="halloumi" edge={{ color: "halloumi-crust", width: 1.6 }} />,
  },
  lentils: {
    drawing: (
      <>
        <Ovals at={[[0, -2, -15]]} size={[34, 28]} fill="lentils" />
        <Ovals at={[[-8, -6, 20], [-2, -9, 20], [5, -6, 20], [10, 0, 20], [3, 3, 20], [-5, 2, 20], [0, -2, 20]]} size={[5.2, 4]} fill="lentils-light" />
      </>
    ),
  },
  egg: {
    size: "small",
    drawing: (
      <>
        <Ovals at={[[-6, -3, 20], [9, 4, -30]]} size={[17, 14]} fill="white" />
        <Ovals at={[[-6, -3], [9, 4]]} size={[8, 8]} fill="yolk" />
      </>
    ),
  },
  pasta: {
    drawing: [[30, 26], [25, 22], [19, 18], [13, 14]].map(([rx, ry], index) => (
      <ellipse key={rx} rx={rx} ry={ry} transform={`rotate(${index * 38})`} style={{ fill: "none", stroke: color("pasta"), strokeWidth: 3.2 }} />
    )),
  },
  potato: {
    drawing: (
      <Ovals at={[[-1, -8, -20], [-4, 8, 30, "potato-dark"], [9, -16, 10, "potato-dark"], [6, 21, -10]]} size={[16.5, 13]} fill="potato" />
    ),
  },
  mash: { drawing: <path d="M-6 -4Q2 -20 18 -17Q24 -8 12 4Q0 12 -6 -4z" style={{ fill: color("mash") }} /> },
  rice: {
    drawing: (
      <>
        <Ovals at={[[3, -2, 20]]} size={[32, 40]} fill="rice" />
        <Ovals at={[[-2, -10], [4, -4, 40], [-3, 2, 80], [7, 6, 120], [2, 10, 160], [8, -12, 200]]} size={[4.8, 2]} fill="rice-grain" />
      </>
    ),
  },
  carrot: { size: "small", drawing: <Blocks at={sticks} size={[22, 5]} corner={2.5} fill="carrot" /> },
  parsnip: { size: "small", drawing: <Blocks at={sticks} size={[22, 5]} corner={2.5} fill="parsnip" /> },
  pepper: {
    size: "wide",
    drawing: (
      <Blocks
        at={[
          [-16, -12, 40], [-6, -20, 60, "yolk"], [9, -17, 100], [18, -4, 70, "green"],
          [-15, 8, 120, "yolk"], [14, 12, 30], [-2, 19, 90, "green"],
        ]}
        size={[6, 21]}
        corner={3}
        fill="red"
      />
    ),
  },
  peas: {
    drawing: (
      <Ovals
        at={[[-14, -8], [-4, -16], [8, -12], [16, 0], [9, 12], [-5, 15], [-15, 6], [0, -1], [4, 5], [-7, 0]]}
        size={[6.6, 6.6]}
        fill="green"
      />
    ),
  },
  tomato: { size: "small", drawing: <Ovals at={[[-6, -2], [5, -4], [1, 6]]} size={[10, 10]} fill="red" /> },
  chickpeas: {
    drawing: (
      <Ovals at={[[-6, -8], [2, -14], [11, -14], [-7, 4], [0, 12], [9, 16], [4, -2], [10, 6], [-1, 3]]} size={[9.2, 9.2]} fill="chickpea" />
    ),
  },
  kidneyBeans: {
    size: "wide",
    drawing: (
      <Ovals
        at={[
          [-16, -14, 20], [-4, -20, 70], [12, -16, 10], [20, -2, 80], [14, 13, 30],
          [-2, 20], [-17, 10, 60], [-22, -2, 100], [6, 8, 50], [-8, 6, 10],
        ]}
        size={[10, 6.6]}
        fill="kidney-bean"
      />
    ),
  },
  lingonberries: { size: "small", drawing: <Ovals at={[[-6, -5], [-1, -1], [-6, 3], [0, -8]]} size={[6.8, 6.8]} fill="lingonberry" /> },
  cream: { drawing: <path d="M-11 -3Q-10 -12 0 -10Q11 -11 11 -1Q10 8 0 7Q-10 8 -11 -3z" style={{ fill: color("white") }} /> },
  dill: {
    drawing: (
      <Strokes
        d="M0 9V-9M0 5L-5 1M0 5L5 1M0 0L-5 -4M0 0L5 -4M0 -5L-3 -8M0 -5L3 -8"
        at={[[-2, -5, 50], [6, 10, 10]]}
        stroke="dill"
        width={1.5}
      />
    ),
  },
  herb: { drawing: <Leaves at={[[-4, -3, -40], [5, -4, 40, "leaf-light"]]} /> },
  springOnion: { drawing: <Ovals at={[[-4, -4], [4, -1], [-1, 2]]} size={[4.4, 4.4]} fill="white" edge={{ color: "leaf-light", width: 1.5 }} /> },
  chilli: { drawing: <Strokes d="M0 0Q5 -3 9 2" at={[[2, -7], [3, 14, 20]]} stroke="red" width={2.6} /> },
  citrus: {
    drawing: (
      <>
        <Ovals at={[[0, 0]]} size={[14, 14]} fill="lemon" />
        <Ovals at={[[0, 0]]} size={[11.2, 11.2]} fill="lemon-light" />
        <Strokes d="M-4.9 0H4.9M-2.5 -4.2L2.5 4.2M2.5 -4.2L-2.5 4.2" stroke="lemon" width={1.2} />
      </>
    ),
  },
  unknown: { size: "small", drawing: <Ovals at={[[-5, -6], [6, -2, 0, "unknown-dark"], [-2, 7]]} size={[17, 17]} fill="unknown" /> },
  breaded: {
    drawing: (
      <>
        <Blocks at={[[-3, -11, -18], [2, 2, -18], [6, 15, -18]]} size={[30, 9.5]} corner={3} fill="crust" />
        <Ovals at={[[-9, -10], [3, -13], [-4, 4], [8, 0], [0, 17], [12, 13]]} size={[4, 2.6]} fill="cheese" />
      </>
    ),
  },
  patties: {
    drawing: (
      <>
        <Ovals at={[[-3, -13, 10], [8, 1, -20], [-5, 13, 5]]} size={[23, 18]} fill="meatball" />
        <Strokes d="M-6 -2Q0 -5 6 -2M-6 3Q0 0 6 3" at={[[-3, -13, 10], [8, 1, -20], [-5, 13, 5]]} stroke="meatball-light" width={1.6} />
      </>
    ),
  },
  meatSauce: {
    drawing: (
      <>
        <Ovals at={[[0, 0, -15]]} size={[38, 32]} fill="tomato-sauce" />
        <Ovals at={[[-9, -5], [0, -9], [8, -6, 0, "meatball-light"], [11, 3], [3, 1], [-5, 3, 0, "meatball-light"], [-1, 10], [7, 9]]} size={[6.4, 5]} fill="meatball" />
      </>
    ),
  },
  drumstick: {
    drawing: ([[-4, -8, 35], [4, 11, 60]] as const).map((spot) => (
      <g key={String(spot)} transform={`translate(${spot[0]} ${spot[1]}) rotate(${spot[2]})`}>
        <Blocks at={[[0, 14]]} size={[4.5, 14]} corner={2} fill="bone" />
        <Ovals at={[[-1.8, 21], [1.8, 21]]} size={[5, 5]} fill="bone" />
        <Ovals at={[[0, 0]]} size={[17, 24]} fill="roast" />
        <Strokes d="M-4 -6Q-6 -1 -4 4" stroke="roast-light" width={2} />
      </g>
    )),
  },
  burger: {
    drawing: (
      <>
        <Ovals at={[[0, 2, 0], [0, 2, 45], [0, 2, 90], [0, 2, 135]]} size={[43, 36]} fill="green" />
        <Ovals at={[[0, 0]]} size={[35, 35]} fill="bun" />
        <Ovals at={[[-8, -6, 30], [1, -10, 80], [9, -4, 10], [-3, 2, 120], [6, 7, 60], [-10, 5, 0]]} size={[3.6, 2]} fill="bone" />
      </>
    ),
  },
  grains: {
    drawing: (
      <>
        <Ovals at={[[3, -2, 20]]} size={[32, 40]} fill="bone" />
        <Ovals at={[[-3, -11], [5, -13], [-6, -2], [2, -4], [10, -5], [-3, 6], [6, 4], [12, 6], [2, 13]]} size={[3.6, 3.6]} fill="chickpea" />
      </>
    ),
  },
  olives: {
    drawing: (
      <>
        <Ovals at={[[-7, 3], [4, -6], [6, 7]]} size={[6.4, 6.4]} fill="olive" />
        <Ovals at={[[-7, 3], [4, -6], [6, 7]]} size={[2.2, 2.2]} fill="bone" />
      </>
    ),
  },
  nuts: {
    drawing: <Strokes d="M-2.5 1.5Q0 -3 3 1" at={[[-7, 2, 20], [3, -7, -40], [7, 6, 80]]} stroke="nut" width={3.2} />,
  },
};

const heap: readonly Spot[] = [[-6, -9], [6, -5, 60], [-7, 5, 130], [5, 8, 200]];

/** A food without a drawing of its own is a heap of its pieces. */
export const drawingFor = (form: PlateForm): FoodDrawing =>
  drawings[form] ?? {
    size: "small",
    drawing: heap.map(([x, y, turn = 0]) => (
      <g key={turn} transform={`translate(${x} ${y}) rotate(${turn})`}>
        {foodPieces[form]}
      </g>
    )),
  };
