/** Shorter ones are parts of too many other words, as "öl" in "mjöl". */
const shortestPart = 3;

/** Finds what kind of ware a name is, since a Swedish name says it last: "lammfärs" and "västerbottensost". The longest ending is the most exact. */
export function byEnding(endings: Iterable<string>): (name: string) => string | undefined {
  const longestFirst = [...endings].sort((a, b) => b.length - a.length);
  // The planner asks for the same names all the time.
  const known = new Map(longestFirst.map((ending): [string, string | undefined] => [ending, ending]));
  return (name) => {
    if (!known.has(name)) {
      const withoutPercent = name.replace(/ [\d,.]+ ?%$/u, "");
      // First without a flavour as "med vitlök", and then each word with the last one first.
      const parts = [withoutPercent.split(" med ")[0] ?? name, ...withoutPercent.split(" ").toReversed()];
      known.set(name, parts.map((part) => longestFirst.find((ending) => part === ending || (ending.length >= shortestPart && part.endsWith(ending)))).find(Boolean));
    }
    return known.get(name);
  };
}
