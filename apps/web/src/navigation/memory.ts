// Each step in the history has its own memory, which is there also after a reload.
export const recall = <T extends object>(): Partial<T> => history.state ?? {};
export const remember = (memory: object) => history.replaceState({ ...recall(), ...memory }, "");
/** To the place that was remembered on the way down. Returns nothing, since newer browsers give a promise that React would take for a cleanup. */
export const restoreScroll = () => void window.scrollTo(0, recall<{ scroll: number }>().scroll ?? 0);
