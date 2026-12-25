/** Puts recipes in an order that looks random, but is the same for the same seed. A new recipe does not change the order of the others. */
export const rankIn = (seed: number) => (id: string): number => {
  // FNV-1a, and then the last steps of MurmurHash3, since ids that are almost the same must not end up together.
  let hash = 0x811c9dc5;
  for (const character of `${seed} ${id}`) hash = Math.imul(hash ^ (character.codePointAt(0) ?? 0), 0x01000193);
  hash = Math.imul(hash ^ (hash >>> 16), 0x85ebca6b);
  hash = Math.imul(hash ^ (hash >>> 13), 0xc2b2ae35);
  return (hash ^ (hash >>> 16)) >>> 0;
};
