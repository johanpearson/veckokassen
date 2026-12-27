import { PlainPage } from "../design/PlainPage";
import { Tabs } from "../navigation/Tabs";
import { profileUrl } from "../profile/profile-url";
import { profileTexts } from "../profile/profile.texts";
import { HouseholdList } from "./HouseholdList";
import { householdsTexts } from "./households.texts";
import { HouseholdsStatusText } from "./HouseholdsStatusText";
import { useHouseholds } from "./use-households";

/** For whoever runs the app. */
export function HouseholdsScreen() {
  const { loaded, setLoaded, status, load } = useHouseholds();
  return (
    <PlainPage title={householdsTexts.title} back={{ href: profileUrl, name: profileTexts.title }} tabs={<Tabs shown="family" />}>
      <HouseholdsStatusText status={status} isLoaded={loaded !== undefined} />
      {loaded && <HouseholdList loaded={loaded} setInvites={(invites) => setLoaded({ ...loaded, invites })} reload={load} />}
    </PlainPage>
  );
}
