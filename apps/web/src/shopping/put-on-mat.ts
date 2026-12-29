import { newOwnItem } from "./new-own-item";
import { addWaitingOwn, ownNow, phoneList, showMat } from "./phone-list";
import { sendWaiting } from "./sync-list";

/** From a screen without the list. In the phone at once, and sent when there is a network. Lista opens Mat next. false when the database refused it. */
export async function putOnMat(text: string): Promise<boolean> {
  const change = newOwnItem(text);
  addWaitingOwn(change);
  showMat();
  await sendWaiting();
  // Not from the outcome, since a refresh can have sent it.
  return ownNow(phoneList()).some(({ id }) => id === change.id);
}
