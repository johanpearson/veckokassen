import { useEffect, useState } from "react";

/** Starts the app again when it comes back from the background another day. */
export function useToday(): Date {
  const [today] = useState(() => new Date());
  useEffect(() => {
    const check = () => {
      if (!document.hidden && new Date().toDateString() !== today.toDateString()) location.reload();
    };
    document.addEventListener("visibilitychange", check);
    return () => document.removeEventListener("visibilitychange", check);
  }, [today]);
  return today;
}
