import type { ReactNode } from "react";
import { RowContent } from "../design/RowContent";
import { profileTexts } from "../profile/profile.texts";
import { profileUrl } from "../profile/profile-url";
import { usualUrl } from "../week/week-url";
import { familyTexts } from "./family.texts";
import { StoreLinks } from "./StoreLinks";

/** What the household has chosen, and the person's own. More rows go first. */
export const FamilyLinks = ({ children }: { children?: ReactNode }) => (
  <div className="link-rows">
    {children}
    <a className="link-row" href={usualUrl}>
      <RowContent title={familyTexts.usual} />
    </a>
    <StoreLinks />
    <a className="link-row" href={profileUrl}>
      <RowContent title={profileTexts.title} text={profileTexts.about} />
    </a>
  </div>
);
