import { type PointerEvent, type TransitionEvent, useState } from "react";
import type { BehindRowProps } from "./BehindRow";
import { type Drop, useDrag } from "./use-drag";

/** How far a swipe has to go, in pixels. */
const farEnough = 96;
/** Android's back gesture starts this near the sides of the screen. */
const edge = 32;

/** A mouse has the buttons, and selects text. */
const canStart = ({ pointerType, clientX }: PointerEvent) => pointerType !== "mouse" && clientX > edge && clientX < innerWidth - edge;

interface Swiped {
  readonly offset: number;
  readonly isChecked: boolean;
}

function behindAt({ offset, isChecked }: Swiped): BehindRowProps {
  const toRight = isChecked ? "uncheck" : "check";
  return { action: offset < 0 ? "haveIt" : toRight, isReady: Math.abs(offset) > farEnough };
}

interface SwipeOptions {
  isChecked: boolean;
  onCheck: (isNowChecked: boolean) => void;
  onHaveIt: (() => void) | undefined;
}

export function useSwipe({ isChecked, onCheck, onHaveIt }: SwipeOptions) {
  /** Stays behind the row until it is back. */
  const [left, setLeft] = useState<BehindRowProps>();
  const furthestLeft = onHaveIt ? -Infinity : 0;
  const onDrop = (drop: Drop) => {
    const offset = Math.max(furthestLeft, drop.offset);
    if (offset === 0) return;
    setLeft(behindAt({ offset, isChecked }));
    if (offset > farEnough) onCheck(!isChecked);
    if (offset < -farEnough) onHaveIt?.();
  };
  const drag = useDrag({ axis: "x", canStart, onDrop });
  const offset = Math.max(furthestLeft, drag.offset);
  const onTransitionEnd = ({ target, currentTarget }: TransitionEvent) => {
    if (target === currentTarget) setLeft(undefined);
  };
  return { offset, behind: offset === 0 ? left : behindAt({ offset, isChecked }), handlers: drag.handlers, onTransitionEnd };
}
