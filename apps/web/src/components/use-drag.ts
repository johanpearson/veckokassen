import { type PointerEvent, useRef, useState } from "react";

type Axis = "x" | "y";

interface Finger {
  /** Where it was put down. */
  readonly x: number;
  readonly y: number;
  /** When it last moved, how far it was then, and how fast in pixels per millisecond. */
  readonly time: number;
  readonly along: number;
  readonly speed: number;
  /** Not until it has moved along the axis. Before that it can still be a press or a scroll. */
  readonly isDragging: boolean;
}

export interface Drop {
  /** Pixels from where it was put down. */
  readonly offset: number;
  /** Pixels per millisecond when it was lifted. */
  readonly speed: number;
}

interface DragOptions {
  axis: Axis;
  canStart: (event: PointerEvent) => boolean;
  onDrop: (drop: Drop) => void;
}

/** A finger that has been still for longer than this is not moving, in milliseconds. */
const still = 100;

/** Not a second finger or another mouse button. */
const isFirst = ({ isPrimary, button }: PointerEvent) => isPrimary && button === 0;

const putDown = ({ clientX, clientY, timeStamp }: PointerEvent): Finger => ({ x: clientX, y: clientY, time: timeStamp, along: 0, speed: 0, isDragging: false });

/** The finger after a move, or undefined when it is not down. */
function moved({ clientX, clientY, timeStamp, buttons, isPrimary }: PointerEvent, from: Finger | undefined, axis: Axis): Finger | undefined {
  // A mouse button can be lifted outside the element.
  if (!from || buttons === 0) return undefined;
  if (!isPrimary) return from;
  const [x, y] = [clientX - from.x, clientY - from.y];
  const [along, across] = axis === "x" ? [x, y] : [y, x];
  const speed = (along - from.along) / Math.max(1, timeStamp - from.time);
  // Mixed with the speed before, since single moves are uneven.
  return { ...from, time: timeStamp, along, speed: (from.speed + speed) / 2, isDragging: from.isDragging || Math.abs(along) > Math.max(8, Math.abs(across)) };
}

const dropped = ({ along, speed, time }: Finger, now: number): Drop => ({ offset: along, speed: now - time > still ? 0 : speed });

/** Lets a finger drag an element along one axis. The element needs a touch-action that leaves that axis to us, or the browser scrolls instead. */
export function useDrag({ axis, canStart, onDrop }: DragOptions) {
  const finger = useRef<Finger>(undefined);
  const [offset, setOffset] = useState(0);
  const stop = () => {
    finger.current = undefined;
    setOffset(0);
  };
  const handlers = {
    onPointerDown: (event: PointerEvent) => {
      if (isFirst(event) && canStart(event)) finger.current = putDown(event);
    },
    onPointerMove: (event: PointerEvent) => {
      finger.current = moved(event, finger.current, axis);
      if (!finger.current?.isDragging) return;
      // Not before, since a captured press does not reach the button that was pressed.
      event.currentTarget.setPointerCapture(event.pointerId);
      setOffset(finger.current.along);
    },
    onPointerUp: (event: PointerEvent) => {
      if (!event.isPrimary) return;
      const lifted = finger.current;
      stop();
      if (lifted?.isDragging) onDrop(dropped(lifted, event.timeStamp));
    },
    // The browser took over, for example to scroll.
    onPointerCancel: stop,
  };
  return { offset, handlers };
}
