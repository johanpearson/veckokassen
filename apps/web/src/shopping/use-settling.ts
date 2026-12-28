import { useState } from "react";

/** As long as --spring-long, in milliseconds. */
const spring = 380;

/** Rows that have just been ticked off stay where they are until the tick is in its place. The change itself does not wait. */
export function useSettling(onSettled: (key: string) => void) {
  const [settling, setSettling] = useState<readonly string[]>([]);
  const settle = (key: string) => {
    setSettling((before) => [...before, key]);
    setTimeout(() => {
      onSettled(key);
      setSettling((before) => before.filter((other) => other !== key));
    }, spring);
  };
  return { settling, settle };
}
