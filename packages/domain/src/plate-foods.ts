export type PlatePalette =
  "salmon" | "chicken" | "curry" | "lentils" | "cod" | "beef" | "pork" | "pasta" | "halloumi" | "meatballs" | "neutral";

export type PlateForm =
  | "salmon" | "cod" | "chicken" | "beef" | "pork" | "meatballs" | "halloumi" | "lentils" | "egg"
  | "pasta" | "potato" | "mash" | "rice" | "carrot" | "parsnip" | "pepper" | "peas" | "tomato"
  | "chickpeas" | "kidneyBeans" | "lingonberries"
  | "cream" | "dill" | "herb" | "springOnion" | "chilli" | "citrus"
  | "unknown";

export interface PlateIngredient {
  readonly name: string;
  readonly grams: number;
}

export interface Food {
  readonly form: PlateForm;
  /** A bed lies under everything else. A garnish shows however little there is of it. */
  readonly role: "bed" | "protein" | "side" | "garnish";
  /** Colors the plate when this is the main ingredient. */
  readonly palette: PlatePalette;
  /** Small pieces that can be mixed with other small pieces. */
  readonly loose: boolean;
}

const adjectives = "färsk[at]?|frysta?|tinad|kokta?|strimlade?|skivade?|tärnade?|(fin|grov)?hackade?|benfria?|små|stora?";

/** Matches the whole name, since part of a word can be another food: "fläskgrytbitar", "purjolök", "tomatketchup". */
const wholeName = (names: string) => new RegExp(`^((${adjectives}) )*(${names})$`, "u");

const food = (names: string, form: PlateForm, role: Food["role"], more: Partial<Food> = {}) => ({
  names: wholeName(names),
  food: { form, role, palette: "neutral", loose: false, ...more } satisfies Food,
});

/** Cooked into the dish, so it cannot be seen. */
const notVisible = wholeName(
  [
    "((kallt|varmt|ljummet|kokande) )?vatten",
    "\\p{L}*(buljong|fond)(tärning(ar)?)?",
    "(oliv|raps|solros|sesam|kokos|mat)?olja",
    "((smält|rumsvarmt|osaltat) )?smör",
    "\\p{L}*(mjölk|grädde|mjöl|socker)",
    "((gul|röd|vit)a? )?(röd|scharlotten)?lök(ar)?",
    "vitlök(sklyft(a|or))?",
    "(krossade|passerade) (körsbärs)?tomater|tomater, krossade|tomatpuré",
    "((naturell|turkisk|grekisk) )?(mat|matlagnings)?yoghurt",
    "ströbröd|((japansk|kinesisk) )?soja(sås)?|(flytande )?honung|ghee",
  ].join("|"),
);

const coconutSauce = wholeName("kokos(mjölk|grädde)");

/** A name that is missing here gets a neutral form, which is better than a wrong one. */
const foods = [
  food("lax(filé(er)?|sida)?", "salmon", "protein", { palette: "salmon" }),
  food("(torsk|sej|kolja)(rygg|filé(er)?)?", "cod", "protein", { palette: "cod" }),
  food("kyckling(bröst|lår|inner)?(filé(er)?)?", "chicken", "protein", { palette: "chicken", loose: true }),
  food("(nöt|bland|fläsk|kött|lamm|vego|soja)färs|köttbullar", "meatballs", "protein", { palette: "meatballs" }),
  food("högrev|nötkött|nötgrytbitar", "beef", "protein", { palette: "beef", loose: true }),
  food("fläsk(filé(er)?|kotlett(er)?|karré)|kassler", "pork", "protein", { palette: "pork" }),
  food("halloumi", "halloumi", "protein", { palette: "halloumi" }),
  food("(röda )?linser", "lentils", "protein", { palette: "lentils" }),
  food("ägg", "egg", "protein"),
  food("(fullkorns)?pasta|spagh?etti|penne|fusilli|rigatoni|tagliatelle|linguine|makaroner|(ägg|ris|glas)?nudlar", "pasta", "bed", {
    palette: "pasta",
  }),
  food("potatismos", "mash", "side"),
  food("(fast|mjölig|färsk|bak|del)?potatis(ar)?|(fast|mjölig) potatis", "potato", "side"),
  food("(jasmin|basmati|arborio|risotto|långkorns)?ris", "rice", "side"),
  food("morot|morötter", "carrot", "side"),
  food("palsternack(a|or)", "parsnip", "side"),
  food("((röda?|gula?|gröna?) )?paprik(a|or)", "pepper", "side", { loose: true }),
  food("(gröna )?ärt(a|or|er)", "peas", "side", { palette: "pasta", loose: true }),
  food("kikärt(a|or|er)", "chickpeas", "side"),
  food("kidneybönor|(svarta|bruna) bönor", "kidneyBeans", "side", { loose: true }),
  food("(körsbärs|kvist|plommon)?tomat(er)?", "tomato", "side"),
  food("(rårörda )?lingon(sylt)?", "lingonberries", "side"),
  food("cr[eè]me fra[iî]che|gräddfil", "cream", "garnish"),
  food("dill", "dill", "garnish"),
  food("(blad)?persilja|basilika|koriander", "herb", "garnish"),
  food("salladslök(ar)?", "springOnion", "garnish"),
  food("(röd |grön )?chili(peppar|frukt)?", "chilli", "garnish"),
  food("(citron|lime)(er)?", "citrus", "garnish"),
];

const normalized = ({ name }: PlateIngredient) => name.normalize("NFC").trim().toLowerCase();

export const isCoconutSauce = (ingredient: PlateIngredient) => coconutSauce.test(normalized(ingredient));

/** The food to draw, or undefined when the ingredient cannot be seen on the plate. */
export function foodFor(ingredient: PlateIngredient): Food | undefined {
  const text = normalized(ingredient);
  if (notVisible.test(text)) return undefined;
  return foods.find(({ names }) => names.test(text))?.food ?? { form: "unknown", role: "side", palette: "neutral", loose: false };
}
