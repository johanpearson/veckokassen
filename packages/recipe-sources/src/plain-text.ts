/** The ones that Swedish recipes use. */
const entities = new Map(
  Object.entries({
    amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " ", aring: "å", auml: "ä", ouml: "ö", Aring: "Å", Auml: "Ä", Ouml: "Ö",
    aacute: "á", agrave: "à", ccedil: "ç", eacute: "é", ecirc: "ê", egrave: "è", icirc: "î", iuml: "ï", ntilde: "ñ", oslash: "ø", uuml: "ü",
    frac12: "½", frac14: "¼", frac34: "¾", ndash: "–", mdash: "—", rsquo: "’", deg: "°",
  }),
);

/** The text a reader would see, without tags and HTML entities. Empty when the value is not a text or a number. */
export const plainText = (value: unknown): string =>
  (typeof value === "string" || typeof value === "number" ? String(value) : "")
    .replace(/<[^<>]*>/g, " ")
    .replace(/&(?:#x([\da-f]{1,5})|#(\d{1,6})|([a-z]{2,8}\d{0,2}));/gi, (written, hex, decimal, name) => {
      if (name) return entities.get(name) ?? written;
      return String.fromCodePoint(hex ? parseInt(hex, 16) : Number(decimal));
    })
    // The database cannot store NUL or half of a character pair.
    .replace(/[\0\s\p{Cs}]+/gu, " ")
    .trim();
