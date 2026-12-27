import { useCallback, useEffect, useState } from "react";
import { whenShown } from "../navigation/when-shown";
import { type Households, loadHouseholds } from "./households";

export function useHouseholds() {
  const [loaded, setLoaded] = useState<Households>();
  const [status, setStatus] = useState<"loading" | "loaded" | "notYours" | "unreachable">("loading");
  const load = useCallback(async () => {
    const answer = await loadHouseholds();
    if (typeof answer === "string") return setStatus(answer);
    setStatus("loaded");
    setLoaded(answer);
  }, []);
  useEffect(() => whenShown(load), [load]);
  return { loaded, setLoaded, status, load };
}
