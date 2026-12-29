import { countedTypes, type Frequencies, isAtLeast } from "./frequency.ts";

/** The choices for a week that has begun. With more chosen dinners of each kind than days, no week would follow them, so the most common kinds get fewer. */
export function forDaysLeft<Choices extends Frequencies & { readonly dinners: number }>(choices: Choices, days: number): Choices {
  if (choices.dinners <= days) return choices;
  const left = { ...choices, dinners: days };
  const sum = countedTypes.reduce((all, type) => all + (left[type] ?? 0), 0);
  for (let tooMany = sum - days; tooMany > 0; tooMany -= 1) {
    const most = countedTypes.reduce((a, b) => (Number(left[b]) >= Number(left[a]) ? b : a));
    const fewer = Number(left[most]) - 1;
    // 0 would be none at all.
    Object.assign(left, { [most]: fewer === 0 && isAtLeast(most, left) ? null : fewer });
  }
  return left;
}
