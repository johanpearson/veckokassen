/** In a row, about two seconds. One or a few pictures often miss a barcode that is still there. */
const picturesWithout = 10;

/** Counts a barcode once for as long as it stays in front of the camera. */
export function seenCodes() {
  const missed = new Map<string, number>();
  /** The first code in the picture that was not there already. */
  return (inPicture: readonly string[]): string | undefined => {
    const added = inPicture.find((code) => !missed.has(code));
    for (const [code, times] of missed) missed.set(code, inPicture.includes(code) ? 0 : times + 1);
    for (const [code, times] of missed) if (times >= picturesWithout) missed.delete(code);
    if (added !== undefined) missed.set(added, 0);
    return added;
  };
}
