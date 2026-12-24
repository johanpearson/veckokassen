import type { PlateBase } from "@veckokassen/domain";
import type { ReactNode } from "react";
import { Blocks, Ovals, type Spot, Strokes } from "./shapes";

const browned: readonly Spot[] = [[-17, -13, 20], [-3, -17, -10], [13, -11, 30], [-10, 0, 40], [5, -3], [18, 3, -20], [-18, 10, 10], [-2, 11, -30], [12, 13, 15]];

/** The dish itself, around 0,0 in the plate's 100 x 100 units. */
export const baseDrawings: Record<PlateBase, ReactNode> = {
  gratin: (
    <>
      <Blocks at={[[0, 3]]} size={[54, 44]} corner={7} fill="tomato-sauce" />
      <Blocks at={[[0, -1]]} size={[54, 40]} corner={7} fill="cheese" />
      <Ovals at={browned} size={[9, 6]} fill="crust" />
    </>
  ),
  pie: (
    <>
      <Ovals at={[[0, 0]]} size={[66, 66]} fill="crust" />
      <Ovals at={[[0, 0]]} size={[54, 54]} fill="cheese" />
      <Strokes d="M0 -29V-32" at={Array.from({ length: 20 }, (_, index) => [0, 0, index * 18] as const)} stroke="roast" width={1.8} />
    </>
  ),
  pancakes: (
    <>
      <Ovals at={[[4, 5]]} size={[58, 54]} fill="crust" />
      <Ovals at={[[1, 1]]} size={[58, 54]} fill="cheese" />
      <Ovals at={[[-3, -3]]} size={[58, 54]} fill="crust" />
      <Ovals at={[[-3, -3]]} size={[50, 46]} fill="cheese" />
    </>
  ),
  pizza: (
    <>
      <Ovals at={[[0, 0]]} size={[68, 68]} fill="crust" />
      <Ovals at={[[0, 0]]} size={[57, 57]} fill="tomato-sauce" />
    </>
  ),
  tortilla: (
    <>
      <Ovals at={[[0, 0]]} size={[68, 66]} fill="tortilla" />
      <Ovals at={[[-24, -14, 40], [-6, -27, 10], [19, -22, 30], [27, 6], [-26, 12, 20], [8, 27, 10], [-10, 25, 50]]} size={[7, 5]} fill="crust" />
    </>
  ),
};
