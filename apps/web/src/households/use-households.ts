import { useCallback, useEffect, useState } from "react";
import { whenShown } from "../navigation/when-shown";
import { type Households, loadHouseholds } from "./households";

export type HouseholdsStatus = "loading" | "loaded" | "notYours" | "unreachable";

export function useHouseholds() {
  const [loaded, setLoaded] = useState<Households>();
  const [status, setStatus] = useState<HouseholdsStatus>("loading");
  const load = useCallback(async () => {
    const answer = await loadHouseholds();
    setStatus(typeof answer === "string" ? answer : "loaded");
    // Without an answer, what is shown stays, since a new code would be lost.
    if (answer !== "unreachable") setLoaded(answer === "notYours" ? undefined : answer);
  }, []);
  useEffect(() => whenShown(load), [load]);
  return { loaded, setLoaded, status, load };
}
