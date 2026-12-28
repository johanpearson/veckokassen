import { type PointerEvent, useRef, useState } from "react";

type Axis = "x" | "y";

interface Finger {
  readonly x: number;
  readonly y: number;
  readonly time: number;
  /** Not until it has moved along the axis. Before that it can still be a press or a scroll. */
  readonly isDragging: boolean;
}

interface DragOptions {
  axis: Axis;
  canStart: (event: PointerEvent) => boolean;
  /** Gets how far it was dragged in pixels, and how fast in pixels per millisecond. */
  onDrop: (offset: number, speed: number) => void;
}

/** How far along the axis, or undefined when it is not a drag. */
function draggedBy({ clientX, clientY, isPrimary }: PointerEvent, from: Finger | undefined, axis: Axis) {
  if (!from || !isPrimary) return undefined;
  const [x, y] = [clientX - from.x, clientY - from.y];
  const [along, across] = axis === "x" ? [x, y] : [y, x];
  return from.isDragging || Math.abs(along) > Math.max(8, Math.abs(across)) ? along : undefined;
}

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
      if (event.isPrimary && canStart(event)) finger.current = { x: event.clientX, y: event.clientY, time: event.timeStamp, isDragging: false };
    },
    onPointerMove: (event: PointerEvent) => {
      const along = draggedBy(event, finger.current, axis);
      if (!finger.current || along === undefined) return;
      finger.current = { ...finger.current, isDragging: true };
      // Not before, since a captured press does not reach the button that was pressed.
      event.currentTarget.setPointerCapture(event.pointerId);
      setOffset(along);
    },
    onPointerUp: (event: PointerEvent) => {
      const from = finger.current;
      const along = draggedBy(event, from, axis);
      if (event.isPrimary) stop();
      if (from && along !== undefined) onDrop(along, along / (event.timeStamp - from.time));
    },
    // The browser took over, for example to scroll.
    onPointerCancel: stop,
  };
  return { offset, handlers };
}
