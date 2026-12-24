export type PlatePalette =
  "salmon" | "chicken" | "curry" | "lentils" | "cod" | "beef" | "pork" | "pasta" | "halloumi" | "meatballs" | "neutral";

export type PlateForm =
  | "salmon" | "cod" | "chicken" | "beef" | "pork" | "meatballs" | "halloumi" | "lentils" | "egg"
  | "pasta" | "potato" | "mash" | "rice" | "carrot" | "parsnip" | "pepper" | "peas" | "tomato"
  | "chickpeas" | "kidneyBeans" | "lingonberries"
  | "patties" | "mince" | "meatSauce" | "drumstick" | "sausage" | "bacon" | "shrimp" | "tofu" | "tuna" | "burger"
  | "sweetPotato" | "broccoli" | "spinach" | "mushroom" | "corn" | "feta" | "mozzarella" | "cucumber" | "avocado" | "cabbage" | "lettuce"
  | "greenBeans" | "leek" | "aubergine" | "zucchini" | "beetroot" | "apple" | "blueberries" | "whiteBeans" | "tortellini" | "grains"
  | "olives" | "nuts"
  | "cream" | "dill" | "herb" | "springOnion" | "chilli" | "citrus"
  | "unknown";

export interface PlateIngredient {
  readonly name: string;
  readonly grams: number;
}

export interface Food {
  readonly form: PlateForm;
  /** A bed lies under everything else, and a mound beside a sauce. A garnish shows however little there is of it. */
  readonly role: "bed" | "mound" | "protein" | "side" | "garnish";
  /** Colors the plate when this is the main ingredient. */
  readonly palette: PlatePalette;
  /** Small pieces that can be mixed with other small pieces. */
  readonly loose: boolean;
  /** How a title writes it, when that differs from the ingredient. What the title names is always shown. */
  readonly inTitle?: RegExp;
}

const adjectives = "färsk[at]?|frysta?|tinad|torkade?|rökt|skalade|inlagda?|kokta?|strimlade?|skivade?|tärnade?|(fin|grov)?hackade?|benfria?|små|stora?";

/** Matches the whole name, since part of a word can be another food: "fläskgrytbitar", "purjolök", "tomatketchup". */
const wholeName = (names: string) => new RegExp(`^((${adjectives}) )*(${names})$`, "u");

const food = (names: string, form: PlateForm, role: Food["role"], more: Partial<Food> = {}) => ({
  names: wholeName(names),
  food: { form, role, palette: "neutral", loose: false, ...more } satisfies Food as Food,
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

/** A name that is missing here gets a neutral form, which is better than a wrong one. */
const foods = [
  food("lax(filé(er)?|sida)?", "salmon", "protein", { palette: "salmon", inTitle: /lax/iu }),
  food("(torsk|sej|kolja)(rygg|filé(er)?)?", "cod", "protein", { palette: "cod", inTitle: /torsk|fisk/iu }),
  food("kyckling(bröst|lår|inner)?(filé(er)?)?", "chicken", "protein", { palette: "chicken", loose: true, inTitle: /kyckling/iu }),
  food("hel kyckling|kyckling(klubb(a|or)|lår med ben|ben)", "drumstick", "protein", { palette: "chicken", inTitle: /kyckling/iu }),
  food("(nöt|bland|fläsk|kött|lamm|vego|soja|kalv|kyckling)färs", "mince", "protein", { palette: "meatballs", loose: true, inTitle: /färs/iu }),
  food("köttbullar", "meatballs", "protein", { palette: "meatballs" }),
  food("högrev|nötkött|nötgrytbitar|grytbitar av nöt|(löv|rygg)biff|oxfilé|kalvkött", "beef", "protein", { palette: "beef", loose: true }),
  food("fläsk(filé(er)?|kotlett(er)?|karré)|kassler", "pork", "protein", { palette: "pork" }),
  food("halloumi", "halloumi", "protein", { palette: "halloumi" }),
  food("(röda )?linser", "lentils", "protein", { palette: "lentils", inTitle: /lins/iu }),
  food("ägg", "egg", "protein", { palette: "lentils", inTitle: /ägg(?!nud|plant)/iu }),
  food("falukorv|chorizo|korv|prinskorv|salsiccia", "sausage", "protein", { palette: "pork", loose: true, inTitle: /korv/iu }),
  food("bacon|pancetta|(rimmat )?sidfläsk|skinka", "bacon", "protein", { palette: "pork", loose: true, inTitle: /fläsk|bacon|pancetta|skinka/iu }),
  food("räkor", "shrimp", "protein", { palette: "salmon", loose: true, inTitle: /räk/iu }),
  food("(fast )?tofu", "tofu", "protein", { palette: "chicken", loose: true }),
  food("tonfisk( i (vatten|olja))?", "tuna", "protein", { palette: "salmon", loose: true }),
  food("(hamburger|briochebröd|burgar)bröd", "burger", "protein", { palette: "pork" }),
  food("(fullkorns)?pasta|spagh?etti|penne|fusilli|rigatoni|tagliatelle|linguine|makaroner|(ägg|ris|glas)?nudlar", "pasta", "bed", {
    palette: "pasta",
  }),
  food("tortellini|ravioli|gnocchi", "tortellini", "side", { palette: "pasta", loose: true }),
  food("potatismos", "mash", "mound"),
  food("bulgur|couscous|quinoa|matvete", "grains", "mound"),
  food("(fast|mjölig|färsk|bak|del)?potatis(ar)?|(fast|mjölig) potatis", "potato", "side", { loose: true }),
  food("(jasmin|basmati|arborio|risotto|långkorns)?ris", "rice", "mound"),
  food("morot|morötter", "carrot", "side", { loose: true }),
  food("palsternack(a|or)", "parsnip", "side", { loose: true }),
  food("((röda?|gula?|gröna?) )?paprik(a|or)", "pepper", "side", { loose: true }),
  food("(gröna )?ärt(a|or|er)", "peas", "side", { palette: "pasta", loose: true, inTitle: /(?<!kik|socker)ärt(?!soppa)/iu }),
  food("gula ärt(a|or|er)", "chickpeas", "side", { palette: "halloumi", loose: true }),
  food("kikärt(a|or|er)", "chickpeas", "side", { palette: "halloumi", loose: true, inTitle: /kikärt|falafel/iu }),
  food("kidneybönor|(svarta|bruna) bönor", "kidneyBeans", "side", { palette: "beef", loose: true }),
  food("(körsbärs|kvist|plommon)?tomat(er)?", "tomato", "side", { loose: true }),
  food("(rårörda )?lingon(sylt)?", "lingonberries", "side", { loose: true, inTitle: /lingon/iu }),
  food("sötpotatis(ar)?", "sweetPotato", "side", { loose: true }),
  food("broccoli", "broccoli", "side", { palette: "pork", loose: true, inTitle: /broccoli/iu }),
  food("(baby|blad)?spenat|grönkål|mangold", "spinach", "side", { palette: "meatballs", loose: true, inTitle: /spenat/iu }),
  food("champinjon(er)?|skogschampinjoner|kantareller|(blandad )?svamp", "mushroom", "side", { palette: "pork", loose: true, inTitle: /svamp|champinjon/iu }),
  food("majs(korn)?", "corn", "side", { loose: true }),
  food("fetaost|feta|salladsost", "feta", "side", { palette: "halloumi", loose: true, inTitle: /feta/iu }),
  food("mozzarella", "mozzarella", "side", { palette: "lentils", loose: true }),
  food("(slang)?gurk(a|or)", "cucumber", "side", { loose: true, inTitle: /gurka/iu }),
  food("avokado(r|er)?", "avocado", "side", { loose: true }),
  food("(vit|röd|spets)kål", "cabbage", "side", { loose: true, inTitle: /kål/iu }),
  food("(isbergs|roman|krisp)?sallad|ruccola", "lettuce", "side", { loose: true }),
  food("haricots verts|sockerärt(a|or|er)|gröna bönor|(grön )?sparris", "greenBeans", "side", { loose: true }),
  food("purjolök(ar)?", "leek", "side", { palette: "pork", loose: true, inTitle: /purjo/iu }),
  food("aubergine(r|n)?|äggplant(a|or)", "aubergine", "side", { loose: true, inTitle: /aubergine/iu }),
  food("zucchini|squash", "zucchini", "side", { loose: true }),
  food("rödbet(a|or)", "beetroot", "side", { loose: true, inTitle: /rödbet/iu }),
  food("äpple(n)?", "apple", "side", { loose: true, inTitle: /äpple/iu }),
  food("blåbär", "blueberries", "side", { loose: true, inTitle: /bär/iu }),
  food("(stora )?vita bönor|(smör|borlotti|cannellini)bönor", "whiteBeans", "side", { palette: "halloumi", loose: true }),
  food("(svarta |gröna |kalamata)?oliver", "olives", "garnish"),
  food("(cashew|jord|val)nötter", "nuts", "garnish"),
  food("cr[eè]me fra[iî]che|gräddfil", "cream", "garnish"),
  food("dill", "dill", "garnish"),
  food("(blad)?persilja|basilika|koriander", "herb", "garnish"),
  food("salladslök(ar)?", "springOnion", "garnish"),
  food("(röd |grön )?chili(peppar|frukt)?", "chilli", "garnish"),
  food("(citron|lime)(er)?", "citrus", "garnish"),
];

const normalized = ({ name }: PlateIngredient) => name.normalize("NFC").trim().toLowerCase();

/** The food to draw, or undefined when the ingredient cannot be seen on the plate. */
export function foodFor(ingredient: PlateIngredient): Food | undefined {
  const text = normalized(ingredient);
  if (notVisible.test(text)) return undefined;
  return foods.find(({ names }) => names.test(text))?.food ?? { form: "unknown", role: "side", palette: "neutral", loose: false };
}

/** The food with its form changed to what the title says has been made of it. */
export function cookedAs(food: Food, title: string): Food {
  const made = cooked.find(({ from, words }) => from === food.form && words.test(title));
  return made ? { ...food, form: made.form, loose: false, role: made.role ?? food.role } : food;
}

const cooked: readonly { readonly from: PlateForm; readonly words: RegExp; readonly form: PlateForm; readonly role?: Food["role"] }[] = [
  { from: "mince", words: /bullar/iu, form: "meatballs" },
  { from: "mince", words: /biff|limpa|järpar|dolmar|wallenbergare/iu, form: "patties" },
  { from: "mince", words: /köttfärssås|bolognese/iu, form: "meatSauce" },
  { from: "potato", words: /mos(?![\p{L}])/iu, form: "mash", role: "mound" },
  { from: "chickpeas", words: /falafel/iu, form: "meatballs", role: "protein" },
];
