import { newHouseholdLink } from "../family/family-url";
import type { InviteKind } from "../family/invite-kind";
import { newHouseholdTexts } from "../family/new-household.texts";

/** Only for whoever runs the app. */
export const householdInvites: InviteKind = { create: "create_household_invite", table: "household_invites", link: newHouseholdLink, texts: newHouseholdTexts };
