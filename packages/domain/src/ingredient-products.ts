// shortcut: the flavours and products we have met, add more when they turn up. An unknown one may be a ware of its own.
const flavour = "(?:basilika|chili|citron|dragon|gräslök|lime|paprika|tomat|vitlök|örter)";
const flavoured = new RegExp(String.raw`Arla Köket® (?:lätt )?crème fraiche ${flavour}(?:, ${flavour})* & ${flavour}(?!\p{L})`, "iu");

/** Names with "&" in them, which are otherwise read as two wares: "Lätt crème fraiche paprika & chili". */
export const asOneProduct = (row: string) =>
  row
    .replace(/smör- ?(?:&|och) ?rapsolja(?!\p{L})/iu, "smörolja")
    .replace(flavoured, (product) => product.replace(/(?<=crème fraiche) /iu, " med ").replace(/, | & /gu, "-"));
