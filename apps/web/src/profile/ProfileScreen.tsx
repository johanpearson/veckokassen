import { SignOutButton } from "../account/SignOutButton";
import { RowContent } from "../design/RowContent";
import { PlainPage } from "../design/PlainPage";
import { familyUrl } from "../family/family-url";
import { HouseholdsRow } from "../households/HouseholdsRow";
import { LeaveOrDelete } from "../leaving/LeaveOrDelete";
import { Tabs } from "../navigation/Tabs";
import { tabsTexts } from "../navigation/tabs.texts";
import { NoticesRows } from "../notices/NoticesRows";
import { AboutData } from "./AboutData";
import { NameField } from "./NameField";
import { passwordUrl } from "./profile-url";
import { profileTexts } from "./profile.texts";
import { ProfileStatusText } from "./ProfileStatusText";
import { StartTabChoice } from "./StartTabChoice";
import { useProfile } from "./use-profile";

export function ProfileScreen() {
  const { profile, status, changeName, changeStartTab } = useProfile();
  return (
    <PlainPage title={profileTexts.title} back={{ href: familyUrl, name: tabsTexts.family }} tabs={<Tabs shown="family" />}>
      {profile && <NameField name={profile.name ?? ""} onChange={changeName} />}
      <ProfileStatusText status={status} />
      {!profile && !status && <p>{profileTexts.loading}</p>}
      {profile && <StartTabChoice chosen={profile.startTab} onChange={changeStartTab} />}
      <div className="link-rows">
        <NoticesRows />
        <a className="link-row" href={passwordUrl}>
          <RowContent title={profileTexts.password.title} />
        </a>
        <HouseholdsRow />
        <AboutData />
      </div>
      <SignOutButton />
      <LeaveOrDelete />
    </PlainPage>
  );
}
