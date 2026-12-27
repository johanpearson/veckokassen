import { invitedToStartWith, invitedWith } from "./family-url";

/** Opens the app again with the household. The invite has done its work, so its address goes away. */
export function openHousehold() {
  if (invitedWith() === undefined && invitedToStartWith() === undefined) location.reload();
  else location.replace(import.meta.env.BASE_URL);
}
