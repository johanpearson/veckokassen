/** Each kind of address, without the first part that they all have, and the screen above it. The first one that fits counts. */
const above: readonly (readonly [RegExp, string])[] = [
  [/^(?:allergier|planera|vara-recept|familj|dela|vecka-\d{4}-W\d\d\/inkopslista)$/, ""],
  [/^vecka-\d{4}-W\d\d$/, "planera"],
  [/^(?:butiker|standardval|koper-ofta|profil)$/, "familj"],
  [/^((?:profil|vara-recept|vecka-\d{4}-W\d\d).*)\/[^/]+$/, "$1"],
];

/** The way down from Hem to a screen that was opened from a link, Hem first. Empty for Hem itself, an invite and addresses that do not exist. */
export function screensAbove(path: string): readonly string[] {
  const [address, parent] = above.find(([each]) => each.test(path)) ?? [];
  if (!address || parent === undefined) return [];
  const screen = path.replace(address, parent);
  return [...screensAbove(screen), screen];
}
