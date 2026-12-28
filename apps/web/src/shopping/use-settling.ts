import { useState } from "react";

/** As long as --spring-long, in milliseconds. */
const springTime = () => (matchMedia("(prefers-reduced-motion: reduce)").matches ? 0 : 380);

/** Rows that have just been ticked off stay where they are until the tick is in its place. The change itself does not wait. */
export function useSettling(onSettled: (key: string) => void) {
  const [settling, setSettling] = useState<readonly string[]>([]);
  const settle = (key: string) => {
    setSettling((before) => [...before, key]);
    // One of them, since the same row can have been ticked off again meanwhile.
    setTimeout(() => {
      onSettled(key);
      setSettling((before) => before.toSpliced(before.indexOf(key), 1));
    }, springTime());
  };
  return { settling, settle };
}
