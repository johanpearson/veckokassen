import { type WatchedOffer, watchedOffers } from "@veckokassen/domain";
import type { Database, Phone, StoreWithOffers } from "./database.ts";
import { type News, noticeTexts } from "./notice.texts.ts";
import type { Subscription } from "../_shared/push.ts";

export type { Phone, StoreWithOffers } from "./database.ts";

interface Surroundings {
  readonly database: Database;
  /** undefined without our key. */
  readonly send: ((phone: Subscription, text: string) => Promise<"sent" | "gone">) | undefined;
}

/** The answers are described in docs/plan/plan.json, interface job-notiser. They end up in a public log, so they never name a ware, a store or a phone. */
export async function sendNotices({ database, send }: Surroundings): Promise<Response> {
  const phones = await database.phonesToTell();
  if (!send && phones.length > 0) return Response.json({ problem: "noKey" }, { status: 502 });
  const counts = { sent: 0, removed: 0, failed: 0 };
  for (const phone of phones) {
    // One that fails does not stop the others.
    const outcome = await tell(phone, { database, send }).catch(() => "failed" as const);
    if (outcome) counts[outcome] += 1;
  }
  return counts.failed > 0 ? Response.json({ ...counts, problem: "failed" }, { status: 502 }) : Response.json(counts);
}

/** undefined when nothing was new. */
async function tell(phone: Phone, { database, send }: Surroundings): Promise<"sent" | "removed" | undefined> {
  const news = phone.stores.flatMap(newsIn);
  const outcome = news.length > 0 ? await send?.(phone, JSON.stringify({ title: noticeTexts.title, body: noticeTexts.body(news) })) : undefined;
  if (outcome === "gone") {
    await database.removePhone(phone.endpoint);
    return "removed";
  }
  // Also when nothing was new, so that a campaign that goes on is not forgotten.
  await database.saveTold(phone.endpoint);
  return outcome;
}

/** Only the wares that have become cheaper than what the person knows about. */
function newsIn(store: StoreWithOffers): News[] {
  const told = watchedOffers(store.offers.filter(({ isTold }) => isTold), store);
  const offers = watchedOffers(store.offers, store).filter((offer) => !told.some((known) => known.ware === offer.ware && forOne(known) <= forOne(offer)));
  return offers.length > 0 ? [{ store, offers }] : [];
}

const forOne = ({ kronor, terms }: WatchedOffer) => kronor / terms.count;
