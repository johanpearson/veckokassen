import { useState } from "react";
import { askPrimat, type Problem } from "../stores/ask-primat";

/** One question is enough, since what is watched is searched first. The job at night does the rest. */
export function useStoreSearch(onFound: () => Promise<unknown>) {
  const [status, setStatus] = useState<Problem | "searching">();
  const search = async () => {
    setStatus("searching");
    const { problem } = await askPrimat({ wares: true });
    await onFound();
    setStatus(problem);
  };
  return { status, search };
}
