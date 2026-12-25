import type { Rests } from "./week-rests";
import { weekTexts } from "./week.texts";

export function RestText({ recipeId, rests }: { recipeId: string; rests: Rests | undefined }) {
  const wares = rests?.get(recipeId);
  return wares && <p className="support">{weekTexts.usesRest(wares)}</p>;
}
