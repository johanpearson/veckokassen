// The answers are described in https://primat.nu/api/v3/openapi.json. Each function throws when an answer looks different.

/** The store that Primat itself would choose for the place, else the nearest. null when the chain has none there. */
export const readStore = (chain: string) => (answer: unknown) => {
  const inChain = list(record(answer).stores).map(record).filter((store) => store.chain === chain);
  const store = inChain.find(({ selected }) => selected === true) ?? inChain[0];
  return store ? { key: text(store.key), name: text(store.name), isWhole: store.tier === "full" } : null;
};

export const readProducts = (answer: unknown) => list(record(answer).data).map(readProduct);

function readProduct(value: unknown) {
  const { name, brand, amount, unit, sold_by_weight, gtin, available, prices } = record(value);
  return {
    name: text(name),
    brand: orNull(text, brand),
    amount: orNull(number, amount),
    unit: orNull(text, unit),
    isByWeight: sold_by_weight === true,
    isAvailable: available !== false,
    hasBarcode: typeof gtin === "string",
    prices: readPrices(prices),
  };
}

function readPrices(value: unknown) {
  const prices = record(value);
  const [regular, member, effective] = [prices.regular, prices.member, prices.effective].map((price) => orNull(number, price));
  const [multi, memberMulti] = [prices.multiprice, prices.member_multiprice].map((price) => orNull(readMulti, price));
  return { regular, member, multi, memberMulti, effective, offer: orNull(readOffer, prices.offer) };
}

/** The price of each when buying that many. */
function readMulti(value: unknown) {
  const { price, quantity } = record(value);
  return typeof price === "number" && typeof quantity === "number" ? { price, quantity } : null;
}

function readOffer(value: unknown) {
  const { price, normal_price, label, valid_until } = record(value);
  return { price: orNull(number, price), normal: orNull(number, normal_price), label: orNull(text, label), hasEnd: typeof valid_until === "string" };
}

/** The answer also has the owner's address, which must stay here. */
export function readUsage(answer: unknown) {
  const { api_key, plan } = record(answer);
  const { rows_per_day, rows_returned_today } = record(plan);
  return { rowsPerDay: orNull(number, rows_per_day), rowsToday: number(rows_returned_today), expires: orNull(text, record(api_key).expires_at) };
}

const isRecord = (value: unknown): value is Readonly<Record<string, unknown>> => typeof value === "object" && value !== null;

export function record(value: unknown) {
  if (!isRecord(value)) throw new TypeError("not an object");
  return value;
}

function list(value: unknown): readonly unknown[] {
  if (!Array.isArray(value)) throw new TypeError("not a list");
  return value;
}

export function text(value: unknown): string {
  if (typeof value !== "string") throw new TypeError("not text");
  return value;
}

function number(value: unknown): number {
  if (typeof value !== "number") throw new TypeError("not a number");
  return value;
}

const orNull = <T>(read: (value: unknown) => T, value: unknown) => (value === null || value === undefined ? null : read(value));
