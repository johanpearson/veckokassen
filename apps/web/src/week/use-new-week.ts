import { useEffect } from "react";
import { weekOf } from "./iso-week";

/** Starts the app again when it has been open in the background since last week. */
export function useNewWeek(thisWeek: string) {
  useEffect(() => {
    const check = () => {
      if (weekOf(new Date()) !== thisWeek) location.reload();
    };
    document.addEventListener("visibilitychange", check);
    return () => document.removeEventListener("visibilitychange", check);
  }, [thisWeek]);
}
