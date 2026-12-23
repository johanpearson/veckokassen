import { accountTexts } from "./account.texts";

const minLength = 10;
/** Supabase only reads this many bytes, and refuses more. */
const maxBytes = 72;

export function newPasswordError(password: string): string | undefined {
  if (password.length < minLength) return accountTexts.errors.shortPassword;
  return new TextEncoder().encode(password).length > maxBytes ? accountTexts.errors.longPassword : undefined;
}
