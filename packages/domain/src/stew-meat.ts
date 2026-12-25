const animals = "(?:nöt|kalv|ox|lamm|fläsk|ren|älg|vilt|hjort|rådjurs|vildsvins)";
const stewMeat = new RegExp(
  `^(?:benfri(?:tt|a)? )?(?:${animals}(?:kött|bog|lägg|bringa|karré|grytbitar|kind|kinder)|högrev(?:s(?:bitar|grytbitar|kött)| i (?:gryt)?bitar)?|grytkött|grytbitar(?: av (?:högrev|nöt|fläsk|${animals}kött))?|oxsvans|fransyska|karré)$`,
  "u",
);

/** Meat that is usually cooked slowly. The whole name must match, since "malet nötkött" and "rökt karré" are not for stews. */
export const isStewMeat = (item: string) => stewMeat.test(item.toLowerCase());
