import { newOwnItem } from "./new-own-item";
import { addWaitingOwn } from "./phone-list";
import { sendWaiting } from "./sync-list";

/** From a screen without the list. In the phone at once, and sent when there is a network. */
export function putOnMat(text: string) {
  addWaitingOwn(newOwnItem(text));
  return sendWaiting();
}
