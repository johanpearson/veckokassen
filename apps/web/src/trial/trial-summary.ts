import { chains } from "./chains";
import { type ChainTrial, matchesIn } from "./matches";
import { trialTexts } from "./trial.texts";
import type { Prices, Product } from "./try-primat";

/** Which of the choices are wrong, as "ica smör". */
export type Wrong = ReadonlySet<string>;
export const wrongKey = (chain: string, ware: string) => `${chain} ${ware}`;

/** "kg 3, g 1", the most common first. */
function countEach(names: readonly string[]): string {
  const counts = new Map<string, number>();
  for (const name of names) counts.set(name, (counts.get(name) ?? 0) + 1);
  return [...counts].toSorted(([, a], [, b]) => b - a).map((pair) => pair.join(" ")).join(", ");
}

const fields = {
  regular: ({ prices }) => prices.regular !== null,
  member: ({ prices }) => prices.member !== null,
  multi: ({ prices }) => prices.multi !== null,
  memberMulti: ({ prices }) => prices.memberMulti !== null,
  offer: ({ prices }) => prices.offer !== null,
  offerNormal: ({ prices }) => typeof prices.offer?.normal === "number",
  offerEnd: ({ prices }) => prices.offer?.hasEnd === true,
  offerOnly: ({ prices }) => prices.regular === null && typeof prices.offer?.price === "number",
  conditional: ({ prices }) => needsCardOrMore(prices),
  barcode: ({ hasBarcode }) => hasBarcode,
  weight: ({ isByWeight }) => isByWeight,
} satisfies Record<string, (product: Product) => boolean>;
export type Field = keyof typeof fields;

/** Not everyone can get the lowest price then, so a sum of those would be too low. */
function needsCardOrMore({ regular, effective, member, multi, memberMulti }: Prices): boolean {
  const isLower = effective !== null && effective < (regular ?? 0);
  return isLower && [member, multi?.price, memberMulti?.price].includes(effective);
}

const plainWords = new Set("för kr kronor köp köpa med utan kort medlem medlemmar medlemspris max min gäller endast bara online butik st styck kg per hushåll kund erbj erbjudande erbjudanden rabatt pris jfr jmf jämförpris ord ordinarie betala lägsta spara från plus stammis veckans kampanj extrapris eller och i vid lidl".split(" "));

/** "# för # kr". A word that could be a product or a place becomes a star. */
const maskLabel = (label: string) =>
  label
    .toLowerCase()
    .replaceAll(/\d+(?:[.,:]\d+)*/g, "#")
    .replaceAll(/\p{L}+/gu, (word) => (plainWords.has(word) ? word : "*"));

const countFields = (products: readonly Product[]) => Object.fromEntries(Object.entries(fields).map(([field, has]) => [field, products.filter(has).length])) as Record<Field, number>;

function linesFor(trial: ChainTrial, wrong: Wrong): string[] {
  const matches = matchesIn(trial);
  const chosen = matches.filter(({ product }) => product);
  const wrongs = chosen.filter(({ ware }) => wrong.has(wrongKey(trial.chain, ware))).length;
  const missing = matches.filter(({ hits }) => hits.length === 0).length;
  const counts = trialTexts.counts(trial, { certain: chosen.length - wrongs, unsure: matches.length - chosen.length - missing, missing, wrong: wrongs });
  const problem = trial.isUsedUp ? trialTexts.usedUp(trial.chain) : trial.stopped && trialTexts.stopped(trial.chain, trial.stopped);
  return problem ? [counts, problem] : [counts];
}

/** For the issue, which is public, so no price, product or store may be here. See maskLabel. */
export function summaryOf(trials: readonly ChainTrial[], wrong: Wrong): string[] {
  const products = trials.flatMap(({ found }) => found).flatMap((search) => search.products);
  const usage = trials.findLast((trial) => trial.usage)?.usage;
  const labels = products.map(({ prices }) => prices.offer?.label).filter((label) => typeof label === "string").map(maskLabel);
  return [
    ...trials.flatMap((trial) => linesFor(trial, wrong)),
    ...chains.filter((chain) => !trials.some((trial) => trial.chain === chain)).map(trialTexts.notTried),
    usage && trialTexts.usage(usage, products.length),
    products.length > 0 && trialTexts.fields(countFields(products)),
    products.length > 0 && trialTexts.units(countEach(products.map(({ unit }) => unit ?? trialTexts.noUnit))),
    labels.length > 0 && trialTexts.labels(countEach(labels)),
  ].filter((line) => typeof line === "string");
}
