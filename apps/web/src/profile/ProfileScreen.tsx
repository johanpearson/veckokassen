import { SignOutButton } from "../account/SignOutButton";
import { RowContent } from "../design/RowContent";
import { Group } from "../design/Group";
import { PlainPage } from "../design/PlainPage";
import { familyUrl } from "../family/family-url";
import { HouseholdsRow } from "../households/HouseholdsRow";
import { howItWorksTexts } from "../how-it-works/how-it-works.texts";
import { LeaveOrDelete } from "../leaving/LeaveOrDelete";
import { Tabs } from "../navigation/Tabs";
import { tabsTexts } from "../navigation/tabs.texts";
import { NoticesRows } from "../notices/NoticesRows";
import { AboutData } from "./AboutData";
import { LookChoice } from "./LookChoice";
import { NameField } from "./NameField";
import { howItWorksUrl, passwordUrl } from "./profile-url";
import { profileTexts } from "./profile.texts";
import { ProfileStatusText } from "./ProfileStatusText";
import { StartTabChoice } from "./StartTabChoice";
import { useProfile } from "./use-profile";

const { groups } = profileTexts;

export function ProfileScreen() {
  const { profile, status, changeName, changeStartTab } = useProfile();
  return (
    <PlainPage title={profileTexts.title} back={{ href: familyUrl, name: tabsTexts.family }} tabs={<Tabs shown="family" />}>
      {!profile && !status && <p>{profileTexts.loading}</p>}
      {profile && (
        <Group title={groups.you} look="form-card">
          <NameField name={profile.name ?? ""} onChange={changeName} />
          <StartTabChoice chosen={profile.startTab} onChange={changeStartTab} />
        </Group>
      )}
      <ProfileStatusText status={status} />
      <LookChoice />
      <NoticesRows />
      <Group title={groups.account} look="rows-card">
        <a className="link-row" href={passwordUrl}>
          <RowContent title={profileTexts.password.title} />
        </a>
        <a className="link-row" href={howItWorksUrl}>
          <RowContent title={howItWorksTexts.title} />
        </a>
        <HouseholdsRow />
        <AboutData />
      </Group>
      <Group title={groups.leave} look="rows-card">
        <SignOutButton />
        <LeaveOrDelete />
      </Group>
    </PlainPage>
  );
}
