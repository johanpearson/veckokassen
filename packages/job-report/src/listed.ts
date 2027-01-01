/** "a, b och c" */
export const listed = (names: readonly string[]) => new Intl.ListFormat("sv").format(names);
