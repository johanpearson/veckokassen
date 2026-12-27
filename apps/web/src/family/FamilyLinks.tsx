import type { ReactNode } from "react";
import { RowContent } from "../design/RowContent";
import { profileTexts } from "../profile/profile.texts";
import { profileUrl } from "../profile/profile-url";
import { storesUrl } from "../stores/stores-url";
import { watchedTexts } from "../watching/watched.texts";
import { watchedUrl } from "../watching/watched-url";
import { usualUrl } from "../week/week-url";
import { familyTexts } from "./family.texts";

/** What the household has chosen, and the person's own. More rows go first. */
export const FamilyLinks = ({ children }: { children?: ReactNode }) => (
  <div className="link-rows">
    {children}
    <a className="link-row" href={usualUrl}>
      <RowContent title={familyTexts.usual} />
    </a>
    <a className="link-row" href={watchedUrl}>
      <RowContent title={watchedTexts.title} text={watchedTexts.about} />
    </a>
    <a className="link-row" href={storesUrl}>
      <RowContent title={familyTexts.stores} />
    </a>
    <a className="link-row" href={profileUrl}>
      <RowContent title={profileTexts.title} text={profileTexts.about} />
    </a>
  </div>
);
