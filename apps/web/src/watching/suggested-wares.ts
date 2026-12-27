import { boughtOften, type OftenBought, weeksCounted } from "@veckokassen/domain";
import { answerOf, supabase } from "../account/supabase";
import { dayOf } from "../shopping/own-item";
import { mondayBefore, weekOf, weekOfDay, weeksBefore } from "../week/iso-week";
import { loadDeclined } from "./declined-wares";
import type { WatchedWare } from "./watched-wares";

interface Purchase {
  readonly item: string;
  readonly boughtOn: string;
}

type LoadingWatched = Promise<readonly WatchedWare[] | null | undefined>;

async function loadAnswered(loadingWatched: LoadingWatched) {
  const [watched, declined] = await Promise.all([loadingWatched, loadDeclined()]);
  return watched && declined ? [...watched, ...declined].map(({ ware }) => ware) : undefined;
}

/** None when we can't reach all of it, since the household can have said no to any of them. */
export async function loadSuggested(loadingWatched: LoadingWatched): Promise<OftenBought[]> {
  const today = new Date();
  // shortcut: the database gives at most 1 000 rows, about 125 wares a week. Group them in the database if a household ever buys more.
  const asked = supabase.from("purchases").select("item, boughtOn:bought_on").gte("bought_on", dayOf(mondayBefore({ date: today, weeks: weeksCounted - 1 })));
  const [purchases, answered] = await Promise.all([answerOf(asked.overrideTypes<Purchase[], { merge: false }>()), loadAnswered(loadingWatched)]);
  if (!purchases || !answered) return [];
  const thisWeek = weekOf(today);
  return boughtOften({
    purchases: purchases.map(({ item, boughtOn }) => ({ item, week: weekOfDay(boughtOn) })),
    weeks: [thisWeek, ...weeksBefore(thisWeek, weeksCounted - 1)],
    answered,
  });
}
