import type { ListRow } from "./list-rows";

interface Known {
  readonly usual: readonly string[] | undefined;
  readonly asked: readonly string[] | undefined;
}

/** Those left to buy that are usually at home. Not what the household has written, also on a row of its own, since then somebody wants it. */
export function rowsToAsk({ toBuy, atHome }: Record<"toBuy" | "atHome", readonly ListRow[]>, { usual = [], asked = [] }: Known) {
  const written = [...toBuy, ...atHome].filter(({ own }) => own.length > 0).map(({ item }) => item.name);
  return toBuy.filter(({ item: { name }, isChecked }) => !isChecked && usual.includes(name) && ![...asked, ...written].includes(name));
}
