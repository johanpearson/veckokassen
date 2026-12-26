import { profileTexts } from "../profile/profile.texts";
import { accountTexts } from "./account.texts";

/** What to know before the account is created. */
export const NewAccountHints = () => (
  <>
    <p id="password-hint" className="support">
      {accountTexts.passwordHint}
    </p>
    <p className="support">{profileTexts.data.text}</p>
  </>
);
