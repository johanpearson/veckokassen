import type { Result } from "./result.ts";

/** A newer push stops the run before it. */
export const replacedResult = (title: string): Result => ({ state: "waits", title: `${title} avbröts`, reason: "en nyare ändring testas i stället" });
