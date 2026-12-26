// GitHub Pages gives all of an owner's projects the same storage, so the name must be ours alone.
const storageKey = "veckokassen-day";

/** The empty day on Hem that the person is choosing a recipe for, until Hem is shown again. */
export const chooseFor = (week: string, day: number) => sessionStorage.setItem(storageKey, `${week} ${day}`);
export const forgetChosenDay = () => sessionStorage.removeItem(storageKey);

export function chosenDay(week: string): number | undefined {
  const [askedWeek, day] = sessionStorage.getItem(storageKey)?.split(" ") ?? [];
  return askedWeek === week ? Number(day) : undefined;
}
