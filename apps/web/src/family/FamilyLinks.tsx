import type { ReactNode } from "react";
import { Group } from "../design/Group";
import { RowContent } from "../design/RowContent";
import { profileTexts } from "../profile/profile.texts";
import { profileUrl } from "../profile/profile-url";
import { usualUrl } from "../week/week-url";
import { familyTexts } from "./family.texts";
import { StoreLinks } from "./StoreLinks";

/** What the household uses the most first. More rows for the household go last. */
export const FamilyLinks = ({ children }: { children?: ReactNode }) => (
  <>
    <Group title={familyTexts.planning} look="rows-card">
      <div className="link-rows">
        <a className="link-row" href={usualUrl}>
          <RowContent title={familyTexts.usual} />
        </a>
        <StoreLinks />
      </div>
    </Group>
    <Group title={familyTexts.account} look="rows-card">
      <div className="link-rows">
        <a className="link-row" href={profileUrl}>
          <RowContent title={profileTexts.title} text={profileTexts.about} />
        </a>
        {children}
      </div>
    </Group>
  </>
);
