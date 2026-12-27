import { useEffect, useState } from "react";
import { whenShown } from "../navigation/when-shown";

export type Statistics<T> = T | "loading" | "unreachable";

/** What was shown stays when it cannot be loaded again. */
export function useStatistics<T extends object>(load: () => Promise<T | undefined>): Statistics<T> {
  const [statistics, setStatistics] = useState<Statistics<T>>("loading");
  useEffect(() => whenShown(async () => {
    const loaded = await load();
    setStatistics((before) => loaded ?? (typeof before === "object" ? before : "unreachable"));
  }), [load]);
  return statistics;
}
