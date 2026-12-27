import { answerOf, orAfter, supabase } from "../account/supabase";

const key = import.meta.env.VITE_PUSH_KEY;
/** false until Johan has made the key, see docs/SETUP.md. */
export const hasKey = Boolean(key);
/** On an iPhone only when the app was opened from the home screen. */
export const canShowNotices = () => ["PushManager", "Notification"].every((name) => name in window) && "serviceWorker" in navigator;

const phones = () => supabase.from("phones");

async function subscription() {
  if (!canShowNotices()) return null;
  return (await navigator.serviceWorker.getRegistration())?.pushManager.getSubscription() ?? null;
}

/** The database forgets the phone when the person leaves the household. */
export async function hasNotices(): Promise<boolean> {
  const endpoint = (await subscription())?.endpoint;
  return endpoint !== undefined && (await answerOf(phones().select("endpoint").eq("endpoint", endpoint).maybeSingle())) !== null;
}

/** The phone stops listening also without a network. Then the job takes it away the next time. */
export async function stopNotices(): Promise<void> {
  const now = await subscription();
  if (now) await Promise.allSettled([answerOf(phones().delete().eq("endpoint", now.endpoint)), now.unsubscribe()]);
}

async function subscribe(): Promise<boolean> {
  // One from before can belong to another account or another key.
  await stopNotices();
  const { pushManager } = await navigator.serviceWorker.ready;
  const { endpoint, keys } = (await pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: key })).toJSON();
  return (await answerOf(supabase.rpc("save_my_phone", { endpoint, ...keys }))) === true;
}

/** Call it directly from a press, or the phone does not ask the person. "dismissed": the person closed the question without an answer. */
export async function startNotices(): Promise<"on" | "dismissed" | "denied" | "failed"> {
  const permission = await Notification.requestPermission();
  if (permission !== "granted") return permission === "denied" ? "denied" : "dismissed";
  if (await orAfter(20, false, subscribe().catch(() => false))) return "on";
  await stopNotices();
  return "failed";
}
