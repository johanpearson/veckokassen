export type PlatePalette =
  "salmon" | "chicken" | "lentils" | "cod" | "beef" | "pork" | "pasta" | "halloumi" | "meatballs" | "neutral";

export type PlateForm =
  | "salmon" | "cod" | "chicken" | "beef" | "pork" | "meatballs" | "halloumi" | "lentils" | "egg"
  | "pasta" | "potato" | "mash" | "rice" | "carrot" | "parsnip" | "pepper" | "peas" | "tomato"
  | "chickpeas" | "kidneyBeans" | "lingonberries"
  | "patties" | "mince" | "meatSauce" | "drumstick" | "sausage" | "bacon" | "shrimp" | "tofu" | "tuna" | "breaded" | "burger"
  | "sweetPotato" | "broccoli" | "cauliflower" | "spinach" | "mushroom" | "corn" | "feta" | "mozzarella" | "cucumber" | "avocado" | "cabbage" | "lettuce"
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
  /** How a title writes it. What the title names is shown even when there is little of it. */
  readonly inTitle?: RegExp;
}

const adjectives = "färsk[at]?|frysta?|tinad|torkade?|rökt|skalade|inlagda?|kokta?|strimlade?|skivade?|tärnade?|(fin|grov)?hackade?|benfria?|små|stora?";

/** Matches the whole name, since part of a word can be another food: "fläskgrytbitar", "purjolök", "tomatketchup". */
const wholeName = (names: string) => new RegExp(`^((${adjectives}) )*(${names})$`, "u");

const food = (names: string, form: PlateForm, role: Food["role"], more: Partial<Food> = {}): { readonly names: RegExp; readonly food: Food } => ({
  names: wholeName(names),
  food: { form, role, palette: "neutral", ...more },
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
  food("((gravad|varmrökt|kallrökt) )?lax(filé(er)?|sida)?", "salmon", "protein", { palette: "salmon", inTitle: /lax/iu }),
  food("(torsk|sej|kolja)(rygg|filé(er)?)?", "cod", "protein", { palette: "cod", inTitle: /torsk|fisk/iu }),
  food("kyckling(bröst|lår|inner)?(filé(er)?)?", "chicken", "protein", { palette: "chicken", inTitle: /kyckling/iu }),
  food("hel kyckling|kyckling(klubb(a|or)|lår med ben|ben)", "drumstick", "protein", { palette: "chicken", inTitle: /kyckling/iu }),
  food("(nöt|bland|fläsk|kött|lamm|vego|soja|kalv|kyckling|högrevs|älg)färs", "mince", "protein", { palette: "meatballs", inTitle: /färs/iu }),
  food("fiskpinnar|panerad fisk|strömming(sfilé(er)?)?|(\\p{L}*)?schnit(z|s)el", "breaded", "protein", { palette: "cod", inTitle: /fiskpinn|schnit|strömming/iu }),
  food("köttbullar", "meatballs", "protein", { palette: "meatballs", inTitle: /köttbull/iu }),
  food("högrev|nötkött|nötgrytbitar|grytbitar av nöt|(löv|rygg|flank|ut)?(biff|stek)|oxfilé|entrec[oô]te|kalvkött|lamm(grytbitar|kött|stek|filé)|renskav|älg(skav|kött)|kebab(kött)?", "beef", "protein", { palette: "beef", inTitle: /högrev|biff|kalops|lamm|ren|älg|kebab|entrec/iu }),
  food("fläsk(filé(er)?|kotlett(er)?|karré)|kassler", "pork", "protein", { palette: "pork", inTitle: /fläskfilé|fläskkotlett|karré|kassler/iu }),
  food("halloumi", "halloumi", "protein", { palette: "halloumi", inTitle: /halloumi/iu }),
  food("((röda|gröna|svarta) )?(beluga)?linser", "lentils", "protein", { palette: "lentils", inTitle: /lins/iu }),
  food("ägg", "egg", "protein", { palette: "lentils", inTitle: /ägg(?!nud|plant)/iu }),
  food("(falu|varm|prins|grill)?korv(ar)?|chorizo|salsiccia|isterband", "sausage", "protein", { palette: "pork", inTitle: /korv|chorizo|isterband/iu }),
  food("bacon|pancetta|((rimmat|stekt) )?(sid|stek)?fläsk|skinka", "bacon", "protein", { palette: "pork", inTitle: /fläsk|bacon|pancetta|skinka/iu }),
  food("räkor", "shrimp", "protein", { palette: "salmon", inTitle: /räk/iu }),
  food("(fast )?tofu", "tofu", "protein", { palette: "chicken", inTitle: /tofu/iu }),
  food("tonfisk( i (vatten|olja))?", "tuna", "protein", { palette: "salmon", inTitle: /tonfisk/iu }),
  food("(hamburger|briochebröd|burgar)bröd", "burger", "protein", { palette: "pork" }),
  food("(fullkorns)?pasta|spagh?etti|penne|fusilli|rigatoni|tagliatelle|linguine|makaroner|farfalle|gemelli|(ägg|ris|glas)?nudlar", "pasta", "bed", {
    palette: "pasta",
  }),
  food("tortellini|ravioli|gnocchi", "tortellini", "side", { palette: "pasta", inTitle: /tortellini|ravioli|gnocchi/iu }),
  food("potatismos", "mash", "mound"),
  food("bulgur|couscous|quinoa|matvete", "grains", "mound"),
  food("(fast|mjölig|färsk|bak|del)?potatis(ar)?|(fast|mjölig) potatis|klyftpotatis|pommes( frites)?", "potato", "side", { inTitle: /(?<!söt)potatis|pommes/iu }),
  food("(jasmin|basmati|arborio|risotto|långkorns|sushi)?ris", "rice", "mound"),
  food("morot|morötter", "carrot", "side", { inTitle: /morot|morötter|rotfrukt/iu }),
  food("palsternack(a|or)", "parsnip", "side", { inTitle: /palsternack|rotfrukt/iu }),
  food("((röda?|gula?|gröna?) )?paprik(a|or)", "pepper", "side", { inTitle: /paprik/iu }),
  food("(gröna )?ärt(a|or|er)", "peas", "side", { palette: "pasta", inTitle: /(?<!kik|socker)ärt(?!soppa)/iu }),
  food("gula ärt(a|or|er)", "chickpeas", "side", { palette: "halloumi" }),
  food("kikärt(a|or|er)", "chickpeas", "side", { palette: "halloumi", inTitle: /kikärt|falafel/iu }),
  food("kidneybönor|(svarta|bruna) bönor", "kidneyBeans", "side", { palette: "beef", inTitle: /bönor/iu }),
  food("(körsbärs|kvist|plommon|cocktail)?tomat(er)?", "tomato", "side", { inTitle: /tomat(?!sås|soppa)/iu }),
  food("(rårörda )?lingon(sylt)?", "lingonberries", "side", { inTitle: /lingon/iu }),
  food("sötpotatis(ar)?", "sweetPotato", "side", { inTitle: /sötpotatis/iu }),
  food("broccoli", "broccoli", "side", { palette: "pork", inTitle: /broccoli/iu }),
  food("blomkål(shuvud)?", "cauliflower", "side", { palette: "pork", inTitle: /blomkål/iu }),
  food("(baby|blad)?spenat|grönkål|mangold", "spinach", "side", { palette: "meatballs", inTitle: /spenat/iu }),
  food("champinjon(er)?|skogschampinjoner|kantareller|(blandad )?svamp", "mushroom", "side", { palette: "pork", inTitle: /svamp|champinjon/iu }),
  food("majs(korn)?", "corn", "side", { inTitle: /majs/iu }),
  food("fetaost|feta|salladsost", "feta", "side", { palette: "halloumi", inTitle: /feta/iu }),
  food("mozzarella", "mozzarella", "side", { palette: "lentils", inTitle: /mozzarella/iu }),
  food("(slang)?gurk(a|or)", "cucumber", "side", { inTitle: /gurka/iu }),
  food("avokado(r|er)?", "avocado", "side", { inTitle: /avokado/iu }),
  food("(vit|röd|spets)kål", "cabbage", "side", { inTitle: /(?<!blom)kål/iu }),
  food("(isbergs|roman|krisp)?sallad|ruccola", "lettuce", "side"),
  food("haricots verts|sockerärt(a|or|er)|gröna bönor|(grön )?sparris", "greenBeans", "side", { inTitle: /haricots|sparris|sockerärt/iu }),
  food("purjolök(ar)?", "leek", "side", { palette: "pork", inTitle: /purjo/iu }),
  food("aubergine(r|n)?|äggplant(a|or)", "aubergine", "side", { inTitle: /aubergine|äggplant/iu }),
  food("zucchini|squash", "zucchini", "side", { inTitle: /zucchini|squash/iu }),
  food("rödbet(a|or)", "beetroot", "side", { inTitle: /rödbet/iu }),
  food("äpple(n)?", "apple", "side", { inTitle: /äpple/iu }),
  food("blåbär", "blueberries", "side", { inTitle: /bär/iu }),
  food("(stora )?vita bönor|(smör|borlotti|cannellini)bönor", "whiteBeans", "side", { palette: "halloumi", inTitle: /bönor/iu }),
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
  return foods.find(({ names }) => names.test(text))?.food ?? { form: "unknown", role: "side", palette: "neutral" };
}

/** The food with its form changed to what the title says has been made of it. */
export function cookedAs(food: Food, title: string): Food {
  const made = cooked.find(({ from, words }) => from === food.form && words.test(title));
  return made ? { ...food, form: made.form, role: made.role ?? food.role } : food;
}

const cooked: readonly { readonly from: PlateForm; readonly words: RegExp; readonly form: PlateForm; readonly role?: Food["role"] }[] = [
  { from: "mince", words: /bullar/iu, form: "meatballs" },
  { from: "mince", words: /biff|limpa|pudding|järpar|dolmar|wallenbergare/iu, form: "patties" },
  { from: "mince", words: /köttfärssås|bolognese/iu, form: "meatSauce" },
  { from: "carrot", words: /morotsbiff/iu, form: "patties", role: "protein" },
  { from: "beetroot", words: /rödbetsbiff/iu, form: "patties", role: "protein" },
  { from: "kidneyBeans", words: /bönbiff/iu, form: "patties", role: "protein" },
  { from: "whiteBeans", words: /bönbiff/iu, form: "patties", role: "protein" },
  { from: "potato", words: /mos(?![\p{L}])/iu, form: "mash", role: "mound" },
  { from: "chickpeas", words: /falafel/iu, form: "meatballs", role: "protein" },
];
