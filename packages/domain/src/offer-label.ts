/** What the store's own words ask for to give the price. */
export interface Conditions {
  /** At least so many at a time. */
  readonly count: number;
  readonly needsCard: boolean;
  /** At most so many packages, or purchases of count packages. */
  readonly most: number;
  readonly isMostPurchases: boolean;
  /** Asks for something that the list cannot know, such as an order from home, a coupon or a purchase of a certain sum. */
  readonly isUncertain: boolean;
}

const uncertain = /online|nät|webb|e-?handel|e-?butik|hemlever|kupong|\bapp|aktivera|personlig|handla|köp (?:för|över|på)|minst \d+ ?kr|gratis|(?<!\p{L})få(?!\p{L})|halva/iu;
const card = /medlem|klubb|kort|stammis|plus|prio|med ?mera/iu;
/** "Max 2 köp", "Max. antal: 1" and "1 köp per hushåll". */
const limit = /(?:max\p{L}*|högst)\P{L}*?(?:antal\P{L}*?)?(\d+)(?<purchases> (?:köp|erbjudande|gång))?|(\d+) köp ?(?:per|\/)/iu;
/** Numbers that are not how many: "80 kr", "79,90", "500 g", and 80 in "2 för 80" and "2/80". */
const sums = /\d+(?:[.,:]\d+)?\s?(?:kr|:-|%|(?:[km]?g|[mcd]?l)(?!\p{L}))|\d+[.,:]\d+|(?<=för ?|\/ ?)\d{2,}/giu;
const words = { 1: /(?<!\p{L})ett(?!\p{L})/giu, 2: /(?<!\p{L})två(?!\p{L})/giu, 3: /(?<!\p{L})tre(?!\p{L})/giu, 4: /(?<!\p{L})fyra(?!\p{L})/giu };

/** Such as "2 för 30 kr. Max 2 köp per hushåll". In a store with mostly offers, nothing else says what it takes. */
export function conditionsIn(label: string): Conditions {
  const text = Object.entries(words).reduce((before, [digit, word]) => before.replace(word, digit), label);
  const [found = "", most, purchases, mostPurchases] = limit.exec(text) ?? [];
  // Any other number is taken as how many it asks for. When it is something else, the price is not used, which is better than a guess.
  const counts = text.replace(found, "").replace(sums, "").match(/\d+/gu) ?? [];
  return {
    count: Math.max(1, ...counts.map(Number)),
    needsCard: card.test(text),
    most: Number(most ?? mostPurchases ?? Infinity),
    isMostPurchases: Boolean(purchases ?? mostPurchases),
    isUncertain: uncertain.test(text),
  };
}
