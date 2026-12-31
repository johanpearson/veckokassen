import { whenShown } from "../navigation/when-shown";
import { onNetworkChange } from "../shopping/sync-list";
import { type NoticeChoices, savedNotices } from "./notice-choices";
import { listen, mayListen, stopNotices, subscription } from "./phone-notices";

export interface Notices {
  readonly choices: NoticeChoices;
  /** Whether this phone gets them. */
  readonly isListening: boolean;
}

async function isListeningWith(known: readonly { readonly endpoint: string }[]): Promise<boolean> {
  const endpoint = (await subscription())?.endpoint;
  return known.some((phone) => phone.endpoint === endpoint) || listen().catch(() => false);
}

async function restore(): Promise<Notices | undefined> {
  const saved = await savedNotices();
  if (!saved) return undefined;
  const { phones, ...choices } = saved;
  if (choices.offers || choices.list) return { choices, isListening: mayListen() && (await isListeningWith(phones)) };
  await stopNotices();
  return { choices, isListening: false };
}

let last: Promise<unknown> = Promise.resolve();
/** Makes this phone listen if the person wants notices, and stop if not. A phone can lose its address without the person doing anything. One at a time, or two could take each other's address. undefined when the database did not answer. */
export function restoreNotices(): Promise<Notices | undefined> {
  const restored = last.then(restore);
  last = restored.catch(() => {});
  return restored;
}

/** Now, and each time the person comes back to the app or the network does. An installed app can stay open for days. */
export function keepNotices(show: (notices: Notices | undefined) => void) {
  const work = () => void restoreNotices().then(show);
  const stops = [whenShown(work), onNetworkChange(work)];
  return () => {
    for (const stop of stops) stop();
  };
}
