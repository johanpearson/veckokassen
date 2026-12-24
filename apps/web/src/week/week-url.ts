/** One step below Veckan, so the week is not a part of its own in the address. See navigation.ts. */
export const weekUrl = (week: string) => `${import.meta.env.BASE_URL}vecka-${week}`;
export const shoppingUrl = (week: string) => `${weekUrl(week)}/inkopslista`;
