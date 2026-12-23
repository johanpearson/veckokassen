const entities: Readonly<Record<string, string>> = {
  amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " ", aring: "å", auml: "ä", ouml: "ö", Aring: "Å", Auml: "Ä", Ouml: "Ö",
  eacute: "é", egrave: "è", frac12: "½", frac14: "¼", frac34: "¾", ndash: "–", mdash: "—", rsquo: "’", deg: "°",
};

/** The text a reader would see, without tags and HTML entities. Empty when the value is not a text or a number. */
export const plainText = (value: unknown): string =>
  (typeof value === "string" || typeof value === "number" ? String(value) : "")
    .replace(/<[^<>]*>/g, " ")
    .replace(/&(?:#x([\da-f]{1,5})|#(\d{1,6})|([a-z]{2,8}\d{0,2}));/gi, (written, hex, decimal, name) => {
      if (name) return entities[name] ?? written;
      return String.fromCodePoint(hex ? parseInt(hex, 16) : Number(decimal));
    })
    .replace(/\s+/g, " ")
    .trim();
