/** The choices for the week that was shown last, see last-shown-week.ts. */
export const planUrl = `${import.meta.env.BASE_URL}planera`;
export const weekUrl = (week: string) => `${import.meta.env.BASE_URL}vecka-${week}`;
export const shoppingUrl = (week: string) => `${weekUrl(week)}/inkopslista`;
