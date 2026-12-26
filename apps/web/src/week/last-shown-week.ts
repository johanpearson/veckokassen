// GitHub Pages gives all of an owner's projects the same storage, so the name must be ours alone.
const storageKey = "veckokassen-week";

/** So that Planera shows the week that the person was planning, until the app is closed. */
export const lastShownWeek = () => sessionStorage.getItem(storageKey);
export const rememberWeek = (week: string) => sessionStorage.setItem(storageKey, week);
