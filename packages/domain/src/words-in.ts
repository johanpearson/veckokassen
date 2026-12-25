/** "crème fraîche" is written in many ways. The Swedish letters stay. */
const plainLetters: Readonly<Record<string, string>> = { é: "e", è: "e", ê: "e", î: "i", ï: "i", ô: "o", ñ: "n" };

/** The words in a text, without amounts and signs. */
export const wordsIn = (text: string): readonly string[] =>
  text
    .normalize("NFC")
    // Soft hyphens and zero-width characters, which web pages use to break long words.
    .replace(/[\u00AD\u200B-\u200D\uFEFF]/gu, "")
    .toLowerCase()
    .replace(/[éèêîïôñ]/gu, (letter) => plainLetters[letter] ?? letter)
    .match(/\p{L}+/gu) ?? [];
