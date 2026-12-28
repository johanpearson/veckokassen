import type { PointerEvent } from "react";
import { useDrag } from "./use-drag";

/** How far a swipe has to go, in pixels. */
const farEnough = 96;
/** Android's back gesture starts this near the sides of the screen. */
const edge = 32;

/** A mouse has the buttons, and selects text. */
const canStart = ({ pointerType, clientX }: PointerEvent) => pointerType !== "mouse" && clientX > edge && clientX < innerWidth - edge;

interface SwipeOptions {
  onRight: () => void;
  /** Without it, a swipe to the left does not move anything. */
  onLeft: (() => void) | undefined;
}

export function useSwipe({ onRight, onLeft }: SwipeOptions) {
  const onDrop = (dropped: number) => {
    if (dropped > farEnough) onRight();
    if (dropped < -farEnough) onLeft?.();
  };
  const drag = useDrag({ axis: "x", canStart, onDrop });
  const offset = onLeft ? drag.offset : Math.max(0, drag.offset);
  return { offset, isReady: Math.abs(offset) > farEnough, handlers: drag.handlers };
}
