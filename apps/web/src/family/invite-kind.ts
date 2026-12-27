import { inviteLink } from "./family-url";
import { familyTexts } from "./family.texts";

/** An invite to the own household, or to a new one. The database keeps them apart. */
export interface InviteKind {
  /** The function that creates one. */
  readonly create: string;
  readonly table: string;
  readonly link: (code: string) => string;
  readonly texts: {
    readonly explanation: string;
    /** What is sent. */
    readonly message: (link: string, code: string) => string;
  };
}

export const familyInvites: InviteKind = { create: "create_invite", table: "invites", link: inviteLink, texts: familyTexts };
