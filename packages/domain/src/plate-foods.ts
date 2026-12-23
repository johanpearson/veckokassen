export type PlatePalette =
  "salmon" | "chicken" | "curry" | "lentils" | "cod" | "beef" | "pork" | "pasta" | "halloumi" | "meatballs" | "neutral";

export type PlateForm =
  | "salmon" | "cod" | "chicken" | "beef" | "pork" | "meatballs" | "halloumi" | "lentils" | "egg"
  | "pasta" | "potato" | "mash" | "rice" | "carrot" | "parsnip" | "pepper" | "peas" | "tomato"
  | "chickpeas" | "kidneyBeans" | "lingonberries"
  | "cream" | "dill" | "herb" | "springOnion" | "chilli" | "citrus"
  | "unknown";

export interface Food {
  readonly form: PlateForm;
  /** A bed lies under everything else. A garnish shows however little there is of it. */
  readonly role: "bed" | "protein" | "side" | "garnish";
  /** Colors the plate when this is the main ingredient. */
  readonly palette: PlatePalette;
  /** Small pieces that can be mixed with other small pieces. */
  readonly loose: boolean;
}

const food = (words: RegExp, form: PlateForm, role: Food["role"], more: Partial<Food> = {}) => ({
  words,
  food: { form, role, palette: "neutral", loose: false, ...more } satisfies Food,
});

/** Cooked into the dish, so it cannot be seen. */
const notVisible =
  /(?<!i )(vatten|olja)(?!\p{L})|buljong|fond|smör|mjölk|grädde|mjöl(?!k)|socker(?!ärt)|pulver|vitlök|(?<!sallads)lök|(krossad|passerad)e? tomat|tomatpur/u;

const coconutSauce = /kokos(mjölk|grädde)/;

/** The first match wins. A word that could mean something else is left out: a neutral form is better than a wrong one. */
const foods = [
  food(/lax/, "salmon", "protein", { palette: "salmon" }),
  food(/torsk|sejfilé|kolja/, "cod", "protein", { palette: "cod" }),
  food(/kyckling/, "chicken", "protein", { palette: "chicken", loose: true }),
  food(/färs(?!\p{L})|köttbull/u, "meatballs", "protein", { palette: "meatballs" }),
  food(/högrev|grytbit|(?<!\p{L})nötkött/u, "beef", "protein", { palette: "beef", loose: true }),
  food(/fläsk|kassler/, "pork", "protein", { palette: "pork" }),
  food(/halloumi/, "halloumi", "protein", { palette: "halloumi" }),
  food(/(?<!\p{L})lins(er)?(?!\p{L})/u, "lentils", "protein", { palette: "lentils" }),
  food(/(?<!curry|tomat|miso|chili)pasta(?!s)|spagh?etti|penne|tagliatelle|makaron|nudlar/, "pasta", "bed", { palette: "pasta" }),
  food(/(?<!\p{L})ägg(?!\p{L})/u, "egg", "protein"),
  food(/potatismos/, "mash", "side"),
  food(/potatis/, "potato", "side"),
  food(/(?<!\p{L})(jasmin|basmati|rå|fullkorns)?ris(?!\p{L})/u, "rice", "side"),
  food(/mor[oö]t/, "carrot", "side"),
  food(/palsternack/, "parsnip", "side"),
  food(/paprika/, "pepper", "side", { loose: true }),
  food(/kikärt/, "chickpeas", "side"),
  food(/(?<!\p{L})ärt(a|or)(?!\p{L})/u, "peas", "side", { palette: "pasta", loose: true }),
  food(/(kidney|svarta |bruna )bön/, "kidneyBeans", "side", { loose: true }),
  food(/tomat(?!\p{L}*sås)/u, "tomato", "side"),
  food(/lingon/, "lingonberries", "side"),
  food(/cr[eè]me fra[iî]che|gräddfil/, "cream", "garnish"),
  food(/(?<!\p{L})dill(?!\p{L})/u, "dill", "garnish"),
  food(/persilja|basilika|koriander(?!frö)/, "herb", "garnish"),
  food(/salladslök/, "springOnion", "garnish"),
  food(/(?<!\p{L})chili(peppar|frukt)?(?!\p{L})/u, "chilli", "garnish"),
  food(/(?<!\p{L})(citron|lime)(er)?(?!\p{L})/u, "citrus", "garnish"),
];

const normalized = (name: string) => name.normalize("NFC").toLowerCase();

export const isCoconutSauce = (name: string) => coconutSauce.test(normalized(name));

/** The food to draw, or undefined when the ingredient cannot be seen on the plate. */
export function foodNamed(name: string): Food | undefined {
  const text = normalized(name);
  if (notVisible.test(text)) return undefined;
  return foods.find(({ words }) => words.test(text))?.food ?? { form: "unknown", role: "side", palette: "neutral", loose: false };
}
