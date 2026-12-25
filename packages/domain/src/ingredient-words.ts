export const words = (text: string) => new Set(text.split(" "));

/** What recipes write for each unit. The key is the unit the app uses. */
const unitWords = {
  krm: "krm kryddmått",
  tsk: "tsk tesked teskedar",
  msk: "msk matsked matskedar",
  ml: "ml milliliter",
  cl: "cl centiliter",
  dl: "dl deciliter",
  l: "l liter",
  g: "g gr gram",
  hg: "hg hekto",
  kg: "kg kilo kilogram",
  st: "st stycken styck huvud huvuden",
  burk: "burk burkar",
  förpackning: "förpackning förpackningar förp frp paket pkt påse påsar ask askar flaska flaskor tub tuber",
  klyfta: "klyfta klyftor",
  kruka: "kruka krukor",
  knippe: "knippe knippa knippen bunt buntar",
  näve: "näve nävar handfull",
  skiva: "skiva skivor",
  kvist: "kvist kvistar",
  stjälk: "stjälk stjälkar",
  bit: "bit bitar portionsbit portionsbitar",
  cm: "cm",
  nypa: "nypa nypor",
};

export type Unit = keyof typeof unitWords;

const isUnit = (key: string): key is Unit => key in unitWords;
export const unitNames = Object.keys(unitWords).filter(isUnit);
const units = new Map(unitNames.flatMap((unit) => unitWords[unit].split(" ").map((word) => [word, unit])));
export const unitFor = (word: string | undefined): Unit | undefined => units.get(word ?? "");

/** Says how big one is, which the app has no use for. */
export const sizes = words("stor stort stora liten litet små medelstor medelstort medelstora normalstor normalstora");

/** Always at home, so fine without an amount. */
export const pantry = words("salt havssalt flingsalt peppar svartpeppar vitpeppar olja olivolja rapsolja smör socker vatten");

/** Words that describe the next word, so they are not an ingredient by themselves. */
export const describing = words("gul gula röd röda vit vita grön gröna svart svarta färsk färskt färska torkad torkat torkade fryst frysta mogen moget mogna hel hela");
// shortcut: guesses on the ending, replace with the list of ingredients when stage 2 has one.
export const mayDescribe = (word: string) => describing.has(word) || /(ad|ade|ig|iga|igt|isk|iska|iskt|kt|kta|fri|fria|fritt)$/u.test(word);

/** After "för": "6 morötter (ca 400 g för 4 port)". */
export const forPortions = String.raw` ?för \d+ (?:port|portioner|pers|personer)\.?`;

/** Left in a name, one of these means that part of the row was not understood. */
export const notInName = new Set([
  ...units.keys(),
  ...sizes,
  ...words(
    "en ett två tre fyra fem sex sju åtta nio tio elva tolv halv halvt kvarts tredjedels fjärdedels och eller el alt alternativt resp respektive samt plus att à ca cirka ungefär drygt knappt av från till för per som ev eventuellt gärna " +
      "valfri valfritt valfria annan annat andra liknande motsvarande några par lite mer mycket rejäl rejält rejäla " +
      "portion portioner port person personer pers grader min minuter timme timmar dag dagar vuxna barn omgång omgångar kastrull ugnsform pajform pajformar klick skvätt stänk droppe droppar tärning tärningar kula kulor rulle rullar platta plattor ark " +
      "topping toppning tillbehör garnering servering dekoration något gott gör den det de kopp koppar glas mugg dussin nät säck strut topp toppar gren grenar blad",
  ),
]);
