import { answerOf, orAfter, supabase } from "../account/supabase";

const key = import.meta.env.VITE_PUSH_KEY;
/** false until Johan has made the key, see docs/SETUP.md. */
export const hasKey = Boolean(key);
/** On an iPhone only when the app was opened from the home screen. */
export const canShowNotices = () => ["PushManager", "Notification"].every((name) => name in window) && "serviceWorker" in navigator;

const phones = () => supabase.from("phones");

/** false also when the person has turned them off in the phone's own settings. */
export const mayListen = () => hasKey && canShowNotices() && Notification.permission === "granted";

/** null also when the browser fails or never answers, so that nobody is kept from signing out. */
export async function subscription() {
  if (!canShowNotices()) return null;
  const asked = navigator.serviceWorker.getRegistration().then((registration) => registration?.pushManager.getSubscription());
  return (await orAfter(5, null, asked.catch(() => null))) ?? null;
}

/** The phone stops listening also without a network. Then the job takes it away the next time. */
export async function stopNotices(): Promise<void> {
  const now = await subscription();
  if (now) await orAfter(15, undefined, Promise.allSettled([answerOf(phones().delete().eq("endpoint", now.endpoint)), now.unsubscribe()]));
}

export async function listen(): Promise<boolean> {
  // One from before can belong to another account or another key, or no longer work.
  await stopNotices();
  const asked = navigator.serviceWorker.ready.then(({ pushManager }) => pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: key }));
  // A later answer is never saved, so the phone gets no notices after we have said that it failed.
  const subscribed = await orAfter(15, undefined, asked);
  if (!subscribed) return false;
  const { endpoint, keys } = subscribed.toJSON();
  if ((await answerOf(supabase.rpc("save_my_phone", { endpoint, ...keys }))) === true) return true;
  await stopNotices();
  return false;
}
