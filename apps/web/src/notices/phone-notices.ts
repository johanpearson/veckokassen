import { answerOf, orAfter, supabase } from "../account/supabase";

const key = import.meta.env.VITE_PUSH_KEY;
/** false until Johan has made the key, see docs/SETUP.md. */
export const hasKey = Boolean(key);
/** On an iPhone only when the app was opened from the home screen. */
export const canShowNotices = () => ["PushManager", "Notification"].every((name) => name in window) && "serviceWorker" in navigator;

/** What this phone gets notices about. */
export interface NoticeChoices {
  readonly offers: boolean;
  readonly list: boolean;
}
const nothing: NoticeChoices = { offers: false, list: false };

const phones = () => supabase.from("phones");

/** null also when the browser fails, so that nobody is kept from signing out. */
async function subscription() {
  if (!canShowNotices()) return null;
  const asked = navigator.serviceWorker.getRegistration().then((registration) => registration?.pushManager.getSubscription());
  return (await asked.catch(() => null)) ?? null;
}

/** The database forgets the phone when the person leaves the household. undefined when it did not answer, which is not the same as off. */
export async function noticeChoices(): Promise<NoticeChoices | undefined> {
  // The person can have turned them off in the phone's own settings.
  if (!canShowNotices() || Notification.permission !== "granted") return nothing;
  const endpoint = (await subscription())?.endpoint;
  if (endpoint === undefined) return nothing;
  const saved = await answerOf(phones().select("offers:wants_offers, list:wants_list").eq("endpoint", endpoint));
  return saved ? (saved[0] ?? nothing) : undefined;
}

/** The phone stops listening also without a network. Then the job takes it away the next time. */
export async function stopNotices(): Promise<void> {
  const now = await subscription();
  if (now) await Promise.allSettled([answerOf(phones().delete().eq("endpoint", now.endpoint)), now.unsubscribe()]);
}

async function save(subscribed: PushSubscription, { offers, list }: NoticeChoices): Promise<boolean> {
  const { endpoint, keys } = subscribed.toJSON();
  return (await answerOf(supabase.rpc("save_my_phone", { endpoint, ...keys, wants_offers: offers, wants_list: list }))) === true;
}

async function subscribe(choices: NoticeChoices): Promise<boolean> {
  // One from before can belong to another account or another key.
  await stopNotices();
  const asked = navigator.serviceWorker.ready.then(({ pushManager }) => pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: key }));
  // A later answer is never saved, so the phone gets no notices after we have said that it failed.
  const subscribed = await orAfter(15, undefined, asked);
  return subscribed !== undefined && save(subscribed, choices);
}

/** For a phone that gets notices already. */
export async function changeNotices(choices: NoticeChoices): Promise<"saved" | "notSaved"> {
  const now = await subscription();
  return now && (await save(now, choices)) ? "saved" : "notSaved";
}

/** Call it directly from a press, or the phone does not ask the person. "dismissed": the person closed the question without an answer. */
export async function startNotices(choices: NoticeChoices): Promise<"saved" | "dismissed" | "denied" | "failed"> {
  const permission = await Notification.requestPermission();
  if (permission !== "granted") return permission === "denied" ? "denied" : "dismissed";
  if (await subscribe(choices).catch(() => false)) return "saved";
  await stopNotices();
  return "failed";
}
