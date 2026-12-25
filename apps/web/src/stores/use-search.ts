import { useEffect, useRef, useState } from "react";
import { askPrimat, type Problem } from "./ask-primat";

/** Searches until everything is done, the rows of the day are used up or something goes wrong. What it finds is in the database. */
export function useSearch(onFound: () => Promise<void>) {
  const [status, setStatus] = useState<Problem | "searching">();
  const isLeft = useRef(false);
  useEffect(() => {
    isLeft.current = false;
    return () => void (isLeft.current = true);
  }, []);

  const search = async () => {
    setStatus("searching");
    const { left = 0, problem } = await askPrimat({ wares: true });
    await onFound();
    if (isLeft.current) return;
    if (problem || left === 0) setStatus(problem);
    else await search();
  };
  return { status, search };
}
