import type { PlatePart, PlatePlace } from "@veckokassen/domain";
import type { Spot } from "./shapes";

const round = (value: number) => Math.round(value * 10) / 10;

interface Circle {
  readonly count: number;
  readonly radius: number;
  /** Where the first one is, in radians. */
  readonly start?: number;
  readonly middle?: Spot;
  /** Less than 1 makes it flatter. */
  readonly height?: number;
}

const around = ({ count, radius, start = 0, middle: [x, y] = [0, 0], height = 1 }: Circle): Spot[] =>
  Array.from({ length: count }, (_, index) => {
    const angle = start + (index * 2 * Math.PI) / count;
    return [round(x + radius * Math.cos(angle)), round(y + height * radius * Math.sin(angle)), index * 67];
  });

const spots: Partial<Record<PlatePlace, readonly Spot[]>> = {
  mixed: [...around({ count: 10, radius: 26.5 }), ...around({ count: 5, radius: 11.5, start: 0.6 })],
  // Flatter than the plate, so that it fits a gratin too.
  onTop: [...around({ count: 8, radius: 19, height: 0.74 }), ...around({ count: 3, radius: 6, start: 0.6, height: 0.74 })],
  beside: [[13, -23], [25, -13, 40], [11, -9, 100], [27, 3, 20], [15, 5, 70], [24, 17, 130], [9, 18, 30], [14, 29, 80], [-3, 27, 10]],
};

/** Where the pieces of each food lie, around the middle of the plate. The foods take turns, so that they are spread out. None when it is drawn whole. */
export function spotsFor(part: PlatePart, parts: readonly PlatePart[]): readonly Spot[] {
  const together = parts.filter(({ place }) => place === part.place);
  const turn = together.indexOf(part);
  if (part.place === "ring") {
    const [middle = [0, 0]] = around({ count: together.length, radius: 19, start: (2 * Math.PI * turn) / together.length - Math.PI / 2 });
    return [middle, ...around({ count: 5, radius: 9, middle })];
  }
  return spots[part.place]?.filter((_, index) => index % together.length === turn) ?? [];
}
