import type { PlateForm } from "@veckokassen/domain";
import type { ReactNode } from "react";
import { Blocks, color, Leaves, Ovals, type Spot, Strokes } from "./shapes";

const three: readonly Spot[] = [[-3.4, -2.4], [3.4, -1.6], [-0.4, 3.8]];
const one: readonly Spot[] = [[0, 0]];

/** One piece of each food, about 11 units wide around 0,0, for what is stirred together or lies in a heap. */
export const foodPieces: Partial<Record<PlateForm, ReactNode>> = {
  salmon: (
    <>
      <Blocks at={one} corner={3} size={[13, 11]} fill="salmon" />
      <Strokes d="M-3 -3Q0 -1 3 -3M-3 2Q0 4 3 2" stroke="salmon-line" width={1.4} />
    </>
  ),
  cod: (
    <>
      <Blocks at={one} corner={3} size={[13, 11]} fill="cod" />
      <Strokes d="M-2 -3Q0 0 -2 3M3 -3Q5 0 3 3" stroke="cod-line" width={1.4} />
    </>
  ),
  chicken: (
    <>
      <Blocks at={one} corner={3} size={[13, 11]} fill="chicken-dark" />
      <Blocks at={[[-0.8, -1]]} size={[10, 7]} corner={3} fill="chicken" />
    </>
  ),
  beef: (
    <>
      <Blocks at={one} corner={3} size={[12, 10]} fill="beef-dark" />
      <Blocks at={[[-0.6, -1]]} size={[9, 6]} corner={2.4} fill="beef-light" />
    </>
  ),
  pork: <Ovals at={one} size={[12, 12]} fill="pork" edge={{ color: "pork-crust", width: 1.6 }} />,
  meatballs: (
    <>
      <Ovals at={one} size={[13, 13]} fill="meatball" />
      <Ovals at={[[-2, -2]]} size={[3.6, 3.6]} fill="meatball-light" />
    </>
  ),
  mince: <Ovals at={[[-3.6, -2], [2.6, -3.4, 30, "meatball-light"], [4, 2.6], [-1.6, 3.6, 60, "meatball-light"]]} size={[6.6, 5.2]} fill="meatball" />,
  halloumi: <Blocks at={one} size={[14, 8]} corner={2} fill="halloumi" edge={{ color: "halloumi-crust", width: 1.4 }} />,
  lentils: <Ovals at={three} size={[4.6, 4.6]} fill="lentils" />,
  sausage: <Ovals at={one} size={[11.5, 11.5]} fill="sausage" edge={{ color: "sausage-skin", width: 1.6 }} />,
  bacon: (
    <>
      <Blocks at={one} size={[15, 7]} corner={2} fill="bacon" />
      <Strokes d="M-6 -0.6Q-3 -2 0 -0.6T6 -0.6" stroke="pork" width={2} />
    </>
  ),
  shrimp: (
    <>
      <Strokes d="M-4 4Q-7 -4 0 -5Q6 -5 5 2" stroke="salmon" width={4.6} />
      <Strokes d="M-4.6 0L-2.6 -0.8M-1.4 -4.6L-1 -2.8M4.8 -2.6L3 -1.8" stroke="salmon-line" width={1.2} />
    </>
  ),
  tofu: <Blocks at={one} size={[11, 11]} corner={1.6} fill="cod" edge={{ color: "halloumi-crust", width: 1.4 }} />,
  tuna: <Blocks at={[[-3, -1, 20], [3, 2, -30, "chicken-dark"]]} size={[9, 6]} corner={2.4} fill="tuna" />,
  tortellini: (
    <>
      <Ovals at={one} size={[14, 11]} fill="potato-dark" />
      <Strokes d="M-4 1Q0 -4 4 1" stroke="chickpea" width={1.8} />
    </>
  ),
  potato: <Ovals at={one} size={[14, 11]} fill="potato" />,
  sweetPotato: (
    <>
      <Blocks at={one} corner={3} size={[13, 10]} fill="sweet-potato" />
      <Blocks at={[[-0.6, -1]]} size={[10, 5.6]} corner={2.4} fill="carrot" />
    </>
  ),
  carrot: <Ovals at={one} size={[9, 9]} fill="carrot" edge={{ color: "sweet-potato", width: 1.6 }} />,
  parsnip: <Ovals at={one} size={[9, 9]} fill="parsnip" edge={{ color: "potato-dark", width: 1.6 }} />,
  beetroot: <Ovals at={one} size={[11, 11]} fill="beetroot" edge={{ color: "beetroot-dark", width: 1.6 }} />,
  pepper: <Blocks at={[[-2.6, 0, 20], [3, 1, 50, "yolk"]]} size={[4.6, 13]} corner={2.2} fill="red" />,
  tomato: (
    <>
      <Ovals at={one} size={[11, 11]} fill="red" />
      <Ovals at={[[-2, 0], [2, 0]]} size={[2, 4]} fill="salmon-line" />
    </>
  ),
  broccoli: (
    <>
      <Blocks at={[[0, 5]]} size={[4, 7]} corner={1.6} fill="leaf-light" />
      <Ovals at={[[-4, 0], [4, 0], [0, -3.6]]} size={[8.6, 8.6]} fill="leaf" />
      <Ovals at={[[-3, -1.6], [2.4, -4], [4, 0.6]]} size={[2.2, 2.2]} fill="green" />
    </>
  ),
  cauliflower: (
    <>
      <Blocks at={[[0, 5]]} size={[4, 7]} corner={1.6} fill="cucumber" />
      <Ovals at={[[-4, 0], [4, 0], [0, -3.6]]} size={[8.6, 8.6]} fill="bone" />
      <Ovals at={[[-3, -1.6], [2.4, -4], [4, 0.6]]} size={[2.2, 2.2]} fill="mushroom" />
    </>
  ),
  spinach: <Leaves at={[[-3, 0, -40], [3.4, 1, 50, "leaf-light"]]} />,
  mushroom: (
    <>
      <path d="M-6.5 0.5Q-6 -6 0 -6Q6 -6 6.5 0.5Q3 2.5 2 1.5V6H-2V1.5Q-3 2.5 -6.5 0.5z" style={{ fill: color("mushroom") }} />
      <Strokes d="M-4.5 -0.4Q0 -2 4.5 -0.4" stroke="mushroom-dark" width={1.5} />
    </>
  ),
  corn: <Ovals at={three} size={[4.4, 4.4]} fill="yolk" />,
  peas: <Ovals at={three} size={[5.4, 5.4]} fill="green" />,
  chickpeas: <Ovals at={three} size={[6.4, 6.4]} fill="mash" edge={{ color: "halloumi-crust", width: 1 }} />,
  kidneyBeans: <Ovals at={[[-3.4, -2.4, 20], [3.4, -1, 70], [-1, 4, 130]]} size={[7.4, 5]} fill="kidney-bean" />,
  whiteBeans: <Ovals at={[[-3.4, -2.4, 20], [3.4, -1, 70], [-1, 4, 130]]} size={[7.4, 5]} fill="bone" />,
  lingonberries: <Ovals at={three} size={[5, 5]} fill="lingonberry" />,
  blueberries: <Ovals at={three} size={[5.4, 5.4]} fill="blueberry" />,
  feta: <Blocks at={[[-3, -1, 15], [3.4, 1.6, 50], [0.6, -4.6, 70]]} size={[5.6, 5]} corner={1} fill="white" />,
  mozzarella: <Ovals at={one} size={[14, 12]} fill="white" />,
  cucumber: (
    <>
      <Ovals at={one} size={[11, 11]} fill="cucumber" edge={{ color: "leaf-light", width: 1.6 }} />
      <Ovals at={[[-1.8, 0], [1.4, 1.4], [1, -1.8]]} size={[1.6, 1.6]} fill="green" />
    </>
  ),
  zucchini: <Ovals at={one} size={[11, 11]} fill="cucumber" edge={{ color: "leaf", width: 1.6 }} />,
  aubergine: <Ovals at={one} size={[13, 13]} fill="mushroom" edge={{ color: "aubergine", width: 1.6 }} />,
  avocado: (
    <>
      <path d="M-6 3Q-5 -7 0 -7Q5 -7 6 3Q0 0 -6 3z" style={{ fill: color("green") }} />
      <path d="M-4.4 1.2Q-3.6 -4.8 0 -4.8Q3.6 -4.8 4.4 1.2Q0 -1.4 -4.4 1.2z" style={{ fill: color("cucumber") }} />
    </>
  ),
  cabbage: <Strokes d="M-6 2Q-2 -5 6 -2M-5 5Q0 -1 6 2" stroke="cucumber" width={2.2} />,
  lettuce: (
    <>
      <Ovals at={[[-3, -1, 30], [3, -1, -30], [0, 3]]} size={[10, 8]} fill="green" />
      <Strokes d="M0 5V-3" stroke="cucumber" width={1.4} />
    </>
  ),
  greenBeans: <Strokes d="M-6 1Q0 -3 6 0" at={[[0, -2], [0, 2, 14]]} stroke="leaf-light" width={2.8} />,
  leek: <Ovals at={one} size={[8, 8]} fill="cucumber" edge={{ color: "leaf-light", width: 1.6 }} />,
  apple: (
    <>
      <path d="M-6 2Q0 -8 6 2Q0 6 -6 2z" style={{ fill: color("lemon-light") }} />
      <Strokes d="M-6 2Q0 -8 6 2" stroke="red" width={1.6} />
    </>
  ),
  unknown: <Ovals at={one} size={[13, 13]} fill="unknown" />,
};
