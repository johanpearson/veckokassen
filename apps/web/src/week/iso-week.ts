const dayInMs = 86_400_000;

export const daysSinceMonday = (date: Date) => (date.getDay() + 6) % 7;

/** The Monday that begins this week and as many weeks before it. */
export const mondayBefore = ({ date, weeks }: { readonly date: Date; readonly weeks: number }) => new Date(date.getFullYear(), date.getMonth(), date.getDate() - daysSinceMonday(date) - 7 * weeks);

/** The ISO week of the phone's own day, as "2026-W53". The year is the one that the week belongs to. */
export function weekOf(date: Date): string {
  // Whole days in UTC, which has no hour that is skipped or repeated.
  const day = Date.UTC(date.getFullYear(), date.getMonth(), date.getDate());
  // A week belongs to the year that its Thursday is in.
  const thursday = day + (3 - daysSinceMonday(date)) * dayInMs;
  const year = new Date(thursday).getUTCFullYear();
  const number = Math.floor((thursday - Date.UTC(year, 0, 1)) / (7 * dayInMs)) + 1;
  return `${year}-W${String(number).padStart(2, "0")}`;
}

/** The day as "2020-12-28". Noon is the same day in every time zone that the phone can have. */
export const weekOfDay = (day: string) => weekOf(new Date(`${day}T12:00`));

export const thisWeek = () => weekOf(new Date());
export const nextWeekAfter = (date: Date) => weekOf(new Date(date.getFullYear(), date.getMonth(), date.getDate() + 7));

/** The latest first. */
export function weeksBefore(week: string, count: number): readonly string[] {
  const before = weekBefore(week);
  return count === 0 ? [] : [before, ...weeksBefore(before, count - 1)];
}

export function weekBefore(week: string): string {
  const [year = 0, number = 0] = week.split("-W").map(Number);
  // 4 January is always in the first week.
  return weekOf(new Date(year, 0, 4 + (number - 2) * 7));
}

/** 1 is Monday. Only this week can have days that have passed. */
export const firstDayToPlan = ({ week, today }: { readonly week: string; readonly today: Date }) => (week === weekOf(today) ? daysSinceMonday(today) + 1 : 1);

/** On the weekend it is time for the next week. */
export const weekToPlan = (today: Date) => (daysSinceMonday(today) >= 5 ? nextWeekAfter(today) : weekOf(today));
