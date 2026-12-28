// GitHub Pages gives all of an owner's projects the same storage, so the name must be ours alone.
const storageKey = "veckokassen-fill";

/** The week that the person has asked for recipes to. Only that one is filled, since the choices are also shown to those who only look. */
export const askToFill = (week: string) => sessionStorage.setItem(storageKey, week);
export const isAskedToFill = (week: string) => sessionStorage.getItem(storageKey) === week;
export const forgetWeekToFill = () => sessionStorage.removeItem(storageKey);
