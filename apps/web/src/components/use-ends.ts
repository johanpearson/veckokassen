import { type RefObject, useEffect, useState } from "react";

/** Whether a row that scrolls sideways is at its start and at its end. */
export function useEnds(row: RefObject<HTMLElement | null>) {
  const [isAtStart, setIsAtStart] = useState(true);
  const [isAtEnd, setIsAtEnd] = useState(false);
  // After every render, since the cards can be others.
  useEffect(() => {
    const { current } = row;
    if (!current) return;
    const look = () => {
      // Half a pixel can be left.
      setIsAtStart(current.scrollLeft < 1);
      setIsAtEnd(current.scrollLeft + current.clientWidth > current.scrollWidth - 1);
    };
    look();
    current.addEventListener("scroll", look, { passive: true });
    // The phone is turned.
    window.addEventListener("resize", look);
    return () => {
      current.removeEventListener("scroll", look);
      window.removeEventListener("resize", look);
    };
  });
  return { isAtStart, isAtEnd };
}
