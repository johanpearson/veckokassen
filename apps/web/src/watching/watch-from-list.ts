import { watchedTexts } from "./watched.texts";
import { type WatchedWare, watchWare } from "./watched-wares";

/** All brands from the start. Gives what to tell the person. */
export async function watchFromList(ware: Pick<WatchedWare, "ware">): Promise<string> {
  const saved = await watchWare({ ...ware, onlyBrand: null });
  return saved === "saved" ? watchedTexts.willTell(ware) : watchedTexts.problems[saved];
}
