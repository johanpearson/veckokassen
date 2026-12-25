/** Stops a question or a change when we give up, or it could arrive after a later one. */
export const timeLimit = () => AbortSignal.timeout(15_000);
