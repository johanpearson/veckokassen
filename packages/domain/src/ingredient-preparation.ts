import { words } from "./ingredient-words.ts";

/** "hackad", "hackat" and "hackade", also as "finhackad". */
const forms = (stems: string) => new RegExp(`^(?:fin|grov|ny|tunn|upp|ur|för)?(?:${stems})(?:ad|at|ade)$`, "u");
const cut = forms("hack|skiv|tärn|striml|press|smul|del|halver|kvart|klyft|mos");
const handled = forms("skal|kärn|ans|tin|visp|sil|rost|torrost|puts|rens|tvätt|trimm|kross|mortl|rull|bank|grill|halstr|förväll");
const irregular = words("riven rivet rivna finriven finrivet finrivna grovriven grovrivet grovrivna smält smälta rumsvarm rumsvarmt rumsvarma nymalen nymalet nymalda");
const irregularNotes = words("skuren skuret skurna finskuren finskurna uppskuren uppskurna urtagen urtagna utspädd utspätt utblandad tillagad tillagat tillagade avrunnen avrunnet avrunna sköljd sköljt sköljda kokt kokta stekt stekta brynt brynta kall kallt kalla");

/** Work with a knife or a bowl. The same thing is bought either way. */
export const isPreparation = (word: string) => cut.test(word) || irregular.has(word);
export const manners = words("fint grovt tunt lätt väl");

const shapes = "bit|bitar|strimlor|skivor|klyftor|tärningar|kuber|slantar|stavar|halvor|halvmånar|ringar|buketter|fyrkanter|trianglar|munsbitar|småbitar|centimeterbitar|rumstemperatur";
const sizeInWords = "små|mindre|större|lagom stora|stora|breda|tunna|tjocka|grova|jämna|centimeterstora";
export const inShape = new RegExp(`(?:^| )i (?:(?:${sizeInWords}) )*(?:${shapes})$`, "u");
const fillers = words("och väl i hel hela naturell naturella ekologisk ekologiska saft saften skal skalet vikt");

/** Can stand after a comma or in parentheses without changing what to buy. */
export const isNoteWord = (word: string) =>
  [manners, fillers, irregularNotes].some((group) => group.has(word)) || isPreparation(word) || handled.test(word);
